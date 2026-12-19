import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { screenFolders } from './screen-folders.mjs';
import { registrationCommonComponents } from '../app/screens/application/A101-information-registration/components/common.ts';
import { resolveRegistrationEvents } from '../app/screens/application/A101-information-registration/actions.ts';
import {
    SCREEN_IDS,
    screenIdentities,
    screenNavigation,
} from '../app/screens/catalogue/identities.ts';
import { PERMISSIONS } from '../app/configuration/scope.ts';
const fieldPrefix = SCREEN_IDS.registration + '.field.';
import { screenMetadata } from '../app/screens/catalogue/catalogue.server.ts';
import { loadAllScreenRules, loadScreenRules } from '../app/configuration/catalogue/scope-rules.ts';
// Discovery validates author-owned descriptors; it does not generate registries.
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const screenPaths = new Map(screenFolders(repoRoot).map(({ name, path }) => [name, path]));
const folders = [...screenPaths.keys()].sort();
const identities = screenIdentities.map((x) => x.folder).sort();
if (JSON.stringify(folders) !== JSON.stringify(identities))
    throw Error('Screen folders, identities and metadata must match');
for (const folder of folders) {
    for (const file of [
        'identity.ts',
        'configuration.server.ts',
        'client/screen.tsx',
        'client/project.json',
    ])
        if (!existsSync(join(screenPaths.get(folder), file)))
            throw Error('Missing screen-owned file: ' + folder + '/' + file);
}
if (
    new Set(screenIdentities.map((x) => x.id)).size !== screenIdentities.length ||
    new Set(screenIdentities.map((x) => x.key)).size !== screenIdentities.length
)
    throw Error('Duplicate screen identity');
// Menu and URL come from screen metadata (ADR-043): one screen per path, known permissions only.
{
    const paths = screenNavigation.map((entry) => entry.path);
    if (new Set(paths).size !== paths.length) throw Error('Duplicate screen navigation path');
    for (const entry of screenNavigation) {
        if (!/^([a-z0-9-]+(\/[a-z0-9-]+)*)?$/.test(entry.path))
            throw Error('Invalid navigation path for ' + entry.screenId + ': ' + entry.path);
        if (entry.permission !== undefined && !PERMISSIONS.includes(entry.permission))
            throw Error('Unknown navigation permission for ' + entry.screenId);
    }
}
for (const identity of screenIdentities) {
    if (
        !identity.folder.startsWith(identity.id + '-') ||
        screenMetadata[identity.id]?.identity !== identity
    )
        throw Error('Screen metadata mismatch: ' + identity.id);
    const descriptor = screenMetadata[identity.id];
    const ids = [...descriptor.componentIds, ...Object.values(descriptor.productComponents).flat()];
    if (
        new Set(ids).size !== ids.length ||
        !descriptor.templates.length ||
        new Set(descriptor.templates).size !== descriptor.templates.length
    )
        throw Error('Invalid screen descriptor: ' + identity.id);
}
import { productRegistrations } from '../app/products/registry.ts';
import {
    buildProductTenantRestrictions,
    productAllowsTenant,
} from '../app/configuration/eligibility.ts';
import { tenantCatalogue } from '../app/configuration/catalogue/index.ts';
import { assertComponentId } from '../app/configuration/catalogue/component-ids.ts';
import {
    compositionDefinitions,
    resolveScreenComposition,
    resolveSharedComponents,
} from '../app/configuration/catalogue/composition.ts';
import { templateDefinitions } from '../app/configuration/catalogue/contracts.ts';
import { resolvePolicy } from '../app/configuration/catalogue/policy.ts';
import { resolveScreenConfiguration } from '../app/configuration/catalogue/screen-resolver.ts';
import { resolveApplicationJourney } from '../app/configuration/catalogue/journey-resolver.ts';
import {
    APPLICATION_STAGES,
    journeyStage,
} from '../app/journeys/application/definition/journey.ts';
import { resolveApplicationFlow } from '../app/configuration/catalogue/flow-resolver.ts';
import {
    defaultApplicationFlow,
    isFlowRule,
    possibleDestinations,
} from '../app/journeys/application/definition/rules.ts';
import {
    createHierarchy,
    mergeComponentConfiguration,
    mergeTemplateConfiguration,
    componentTreeIds,
    mergeComponentEvents,
    summaryFieldIds,
} from '../framework/configuration/index.ts';
const catalogue = tenantCatalogue,
    hierarchy = createHierarchy(catalogue.tenants),
    products = Object.keys(catalogue.products);
const productTenants = buildProductTenantRestrictions(hierarchy.ids, productRegistrations);
const identity = {
    version: catalogue.version,
    products,
    ...(Object.keys(productTenants).length ? { productTenants } : {}),
    tenants: Object.fromEntries(
        Object.entries(catalogue.tenants).map(([id, t]) => [
            id,
            t.parentId ? { parentId: t.parentId } : {},
        ]),
    ),
};
const scopeIndexSource =
    '/** Generated minimal identity metadata. Do not edit. Run pnpm compile:config. */\nexport default ' +
    JSON.stringify(identity, null, 2) +
    ' as const;\n';
// A new tenant or product changes the scope index that the resolvers below already imported, so
// write it first and run again in a fresh process (generators rely on this; ADR-044).
{
    const target = new URL('../app/configuration/scope-index.ts', import.meta.url);
    if (!process.argv.includes('--check') && readFileSync(target, 'utf8') !== scopeIndexSource) {
        writeFileSync(target, scopeIndexSource);
        const rerun = spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
            stdio: 'inherit',
        });
        process.exit(rerun.status ?? 1);
    }
}
// Validate every authored scope and component before resolving eligible screens.
for (const [id, descriptor] of Object.entries(screenMetadata)) {
    const rules = await loadAllScreenRules(id);
    for (const local of Object.keys(descriptor.sharedComponents?.registry ?? {})) {
        if (!local.startsWith('shared.'))
            throw Error('Shared component ID must use shared. prefix: ' + local);
        assertComponentId(id + '.' + local);
    }
    for (const legacy of ['rules/scope', 'rules.server.ts'])
        if (existsSync(join(screenPaths.get(descriptor.identity.folder), legacy)))
            throw Error('Use overrides/<scope>.ts instead of ' + legacy + ': ' + id);
    for (const product of Object.keys(descriptor.productComponents))
        if (!products.includes(product))
            throw Error('Unknown component product: ' + id + '/' + product);
    for (const rule of rules) {
        const patch = rule.apply;
        const { tenantId, productId } = rule;
        if (
            (tenantId !== undefined && !hierarchy.has(tenantId)) ||
            (productId !== undefined && !products.includes(productId))
        )
            throw Error('Unknown configuration scope: ' + id);
        for (const local of Object.keys(patch.components ?? {}))
            assertComponentId(id + '.' + local);
        if (patch.formComponents)
            for (const local of componentTreeIds(patch.formComponents, patch.events))
                assertComponentId(id + '.' + local);
        if (patch.events) {
            mergeComponentEvents([patch.events]);
            for (const binding of patch.events) assertComponentId(id + '.' + binding.componentId);
        }
        if (patch.summaryFields)
            for (const local of summaryFieldIds(patch.summaryFields))
                assertComponentId(id + '.' + local);
        if (patch.presentation) {
            const declared = new Set(patch.presentation.ids);
            for (const local of declared) assertComponentId(id + '.' + local);
            for (const rule of patch.presentation.rules)
                for (const local of Object.keys(rule.components))
                    if (!declared.has(local))
                        throw Error('Undeclared presentation target: ' + id + '.' + local);
        }
        if (patch.composition && !Object.hasOwn(compositionDefinitions, id))
            throw Error('Unknown composition screen ' + id);
    }
}
// Which stage an action may lead to from which stage; the workflow state machine enforces the same.
const flowStages = {
    'registration.NEXT': ['confirmation'],
    'confirmation.BACK': ['registration', 'completion'],
    'confirmation.SUBMIT': ['completion'],
    'completion.DETAILS': ['confirmation'],
};
function validateFlow(flow, journey, where) {
    for (const { screen, stage } of journey.steps)
        for (const [action, next] of Object.entries(flow[screen] ?? {})) {
            const key = stage + '.' + action;
            if (!flowStages[key])
                throw Error('Unexpected next-screen action ' + screen + '.' + action);
            if (!next.length || next.at(-1).when !== undefined)
                throw Error(
                    'Next-screen list must end with a default: ' +
                        where +
                        ' ' +
                        screen +
                        '.' +
                        action,
                );
            for (const { when, to } of next) {
                if (when !== undefined && !isFlowRule(when))
                    throw Error('Unknown next-screen rule ' + when + ' in ' + where);
                const target = journey.steps.find((step) => step.screen === to);
                if (!target || !flowStages[key].includes(journeyStage(journey, to)))
                    throw Error(
                        'Ineligible next screen ' +
                            screen +
                            '.' +
                            action +
                            ' -> ' +
                            to +
                            ' in ' +
                            where,
                    );
            }
        }
}
{
    const base = Object.fromEntries(
        Object.entries(screenMetadata)
            .map(([id, m]) => [
                id,
                Object.fromEntries(
                    Object.entries(m.screenActions)
                        .filter(([, a]) => a.next)
                        .map(([name, a]) => [name, a.next]),
                ),
            ])
            .filter(([, actions]) => Object.keys(actions).length),
    );
    if (JSON.stringify(base) !== JSON.stringify(defaultApplicationFlow))
        throw Error('defaultApplicationFlow must equal the next lists in screen metadata');
}

let count = 0;
const scopes = [];
for (const tenantId of hierarchy.ids)
    for (const productId of products) {
        const ancestry = hierarchy.path(tenantId),
            scope = { tenantId, productId },
            base = catalogue.products[productId].coverageOptions;
        for (const id of ancestry) {
            const tenant = catalogue.tenants[id];
            for (const patch of [tenant.settings, tenant.products?.[productId]])
                if (
                    patch?.coverageOptions &&
                    (!patch.coverageOptions.length ||
                        new Set(patch.coverageOptions).size !== patch.coverageOptions.length ||
                        patch.coverageOptions.some((x) => !base.includes(x)))
                )
                    throw Error('Invalid coverage ' + id + '/' + productId);
            for (const key of Object.keys(tenant.products ?? {}))
                if (!products.includes(key)) throw Error('Unknown tenant product ' + key);
        }
        const policy = resolvePolicy(catalogue, tenantId, productId, ancestry);
        const eligible = productAllowsTenant(productTenants, tenantId, productId);
        let registrationComponents;
        for (const [id, def] of Object.entries(templateDefinitions)) {
            const rules = await loadScreenRules(id, scope, ancestry);
            if (Object.hasOwn(compositionDefinitions, id)) {
                const composition = resolveScreenComposition(
                    productId,
                    id,
                    rules.flatMap(({ apply }) => apply.composition ?? []),
                );
                if (id === SCREEN_IDS.registration) {
                    const commonSections = composition
                        .filter(({ renderer }) =>
                            Object.hasOwn(registrationCommonComponents, renderer),
                        )
                        .map(({ id, renderer }) => ({
                            id,
                            children: registrationCommonComponents[renderer].children,
                        }));
                    resolveRegistrationEvents(
                        commonSections,
                        composition.some(({ id }) => id === 'section.productFields')
                            ? rules.flatMap(({ apply }) => apply.formComponents ?? [])
                            : [],
                        mergeComponentEvents(
                            rules.flatMap(({ apply }) => (apply.events ? [apply.events] : [])),
                        ),
                    );
                }
            }
            resolveSharedComponents(
                id,
                rules.flatMap(({ apply }) => apply.sharedComponents ?? []),
            );
            const components = mergeComponentConfiguration(
                rules.flatMap((rule) => (rule.components ? [rule.components] : [])),
            );
            if (id === SCREEN_IDS.registration) registrationComponents = components;
            mergeTemplateConfiguration(
                rules.flatMap(({ apply }) => (apply.template ? [apply.template] : [])),
                id,
                def.ids[0],
                def.ids,
                def.sections,
            );
            if (eligible) {
                await resolveScreenConfiguration(scope, id);
                count++;
            }
        }
        const journey = await resolveApplicationJourney(scope, ancestry);
        if (
            journey.steps.length !== APPLICATION_STAGES.length ||
            APPLICATION_STAGES.some((stage, i) => journey.steps[i]?.stage !== stage)
        )
            throw Error('Journey stages must stay in order: ' + tenantId + '/' + productId);
        const flow = await resolveApplicationFlow(scope, ancestry, journey);
        validateFlow(flow, journey, tenantId + '/' + productId);
        if (eligible)
            scopes.push({
                ...scope,
                policy,
                journey,
                flow,
                components: registrationComponents ?? {},
            });
    }
const constraintKeys = [
    'required',
    'readOnly',
    'defaultValue',
    'minLength',
    'maxLength',
    'min',
    'max',
    'precision',
    'options',
];
function escapeProperty(value) {
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
        .replace(/\f/g, '\\f')
        .replace(/^ +/, (s) => s.replace(/ /g, '\\ '));
}
function backendProperties(scopes) {
    const lines = [
        '# Generated from typed configuration. Do not edit.',
        'version=' + catalogue.version,
    ];
    const put = (key, value) => lines.push(key + '=' + escapeProperty(value));
    put('scope.count', scopes.length);
    scopes.forEach(({ tenantId, productId, policy, journey, flow, components }, i) => {
        const p = 'scope.' + i + '.';
        put(p + 'tenant', tenantId);
        put(p + 'product', productId);
        put(p + 'employerRequired', policy.employerRequired);
        // The backend maps each persisted stage to the screen the scope's journey uses.
        for (const { stage, screen } of journey.steps) put(p + 'journey.' + stage, screen);
        // Allowed destinations of each journey screen action (ADR-045).
        for (const [screen, actions] of Object.entries(flow))
            for (const [action, next] of Object.entries(actions))
                put(p + 'flow.' + screen + '.' + action, possibleDestinations(next).join(','));
        put(p + 'coverage.count', policy.coverageOptions.length);
        policy.coverageOptions.forEach((value, j) => put(p + 'coverage.' + j, value));
        const fields = Object.entries(components).filter(
            ([id, c]) =>
                id.startsWith(fieldPrefix) && constraintKeys.some((key) => c[key] !== undefined),
        );
        put(p + 'field.count', fields.length);
        fields.forEach(([id, c], j) => {
            const q = p + 'field.' + j + '.';
            put(q + 'id', id.substring(fieldPrefix.length));
            for (const key of constraintKeys) {
                if (c[key] === undefined) continue;
                if (key === 'options') {
                    put(q + 'options.count', c.options.length);
                    c.options.forEach((value, k) => put(q + 'options.' + k, value));
                } else put(q + key, c[key]);
            }
        });
    });
    return lines.join('\n') + '\n';
}

const outputs = {
    'app/configuration/scope-index.ts': scopeIndexSource,
    'backend/generated/configuration.properties': backendProperties(scopes),
};
// Nx project.json files are build metadata, not application configuration.
function rejectJson(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
        if (entry.isDirectory()) rejectJson(url);
        else if (entry.name.endsWith('.json') && entry.name !== 'project.json')
            throw Error('Application configuration JSON is forbidden: ' + url.pathname);
    }
}
for (const owner of ['configuration', 'products', 'tenants'])
    rejectJson(new URL('../app/' + owner + '/', import.meta.url));
for (const [name, content] of Object.entries(outputs)) {
    const target = new URL('../' + name, import.meta.url);
    if (process.argv.includes('--check')) {
        if (!existsSync(target) || readFileSync(target, 'utf8') !== content)
            throw Error('Stale generated configuration: ' + name + '; run pnpm compile:config');
    } else {
        mkdirSync(new URL('./', target), { recursive: true });
        writeFileSync(target, content);
    }
}
console.log(
    'Configuration validated: ' +
        count +
        ' screen scopes; ' +
        scopes.length +
        ' backend policy scopes; ' +
        Object.keys(outputs).length +
        ' generated non-JSON artifacts.',
);
