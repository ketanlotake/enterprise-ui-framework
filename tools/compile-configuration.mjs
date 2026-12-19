import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { registrationCommonComponents } from '../workspace/screens/A101-information-registration/components/common.ts';
import { resolveRegistrationEvents } from '../workspace/screens/A101-information-registration/actions.ts';
import { SCREEN_IDS, screenIdentities } from '../workspace/screens/catalogue/identities.ts';
const fieldPrefix = SCREEN_IDS.registration + '.field.';
import {
    screenMetadata,
    screenRuleLoaders,
    loadAllScreenRules,
    loadScreenRules,
} from '../workspace/screens/catalogue/catalogue.server.ts';
// Discovery validates author-owned descriptors; it does not generate registries.
const screenRoot = new URL('../workspace/screens/', import.meta.url);
const folders = readdirSync(screenRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^A\d+-/.test(e.name))
    .map((e) => e.name)
    .sort();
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
        if (!existsSync(new URL(folder + '/' + file, screenRoot)))
            throw Error('Missing screen-owned file: ' + folder + '/' + file);
}
if (
    new Set(screenIdentities.map((x) => x.id)).size !== screenIdentities.length ||
    new Set(screenIdentities.map((x) => x.key)).size !== screenIdentities.length
)
    throw Error('Duplicate screen identity');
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
import { productRegistrations } from '../workspace/tenants/catalogue/src/configuration/product-registry.ts';
import {
    buildProductTenantRestrictions,
    productAllowsTenant,
} from '../workspace/tenants/catalogue/src/eligibility.ts';
import { tenantCatalogue } from '../workspace/tenants/catalogue/src/configuration/index.ts';
import { assertComponentId } from '../workspace/tenants/catalogue/src/configuration/component-ids.ts';
import {
    compositionDefinitions,
    resolveScreenComposition,
    resolveSharedComponents,
} from '../workspace/tenants/catalogue/src/configuration/composition.ts';
import { templateDefinitions } from '../workspace/tenants/catalogue/src/configuration/contracts.ts';
import { resolvePolicy } from '../workspace/tenants/catalogue/src/configuration/policy.ts';
import { resolveScreenConfiguration } from '../workspace/tenants/catalogue/src/configuration/screen-resolver.ts';
import {
    createHierarchy,
    mergeComponentConfiguration,
    mergeTemplateConfiguration,
    componentTreeIds,
    mergeComponentEvents,
    summaryFieldIds,
} from '../framework/configuration/src/index.ts';
const catalogue = tenantCatalogue,
    hierarchy = createHierarchy(catalogue.tenants),
    products = Object.keys(catalogue.products);
const productTenants = buildProductTenantRestrictions(hierarchy.ids, productRegistrations);
// Validate every authored scope and component before resolving eligible screens.
for (const [id, descriptor] of Object.entries(screenMetadata)) {
    const rules = await loadAllScreenRules(id);
    for (const local of Object.keys(descriptor.sharedComponents?.registry ?? {})) {
        if (!local.startsWith('shared.'))
            throw Error('Shared component ID must use shared. prefix: ' + local);
        assertComponentId(id + '.' + local);
    }
    const folder = descriptor.identity.folder;
    for (const kind of ['products', 'tenants']) {
        const directory = new URL(folder + '/rules/scope/' + kind + '/', screenRoot);
        const files = existsSync(directory)
            ? readdirSync(directory)
                  .filter((name) => name.endsWith('.ts'))
                  .sort()
            : [];
        const owners = Object.keys(screenRuleLoaders[id]?.[kind] ?? {});
        const registered = owners.map((name) => name + '.ts').sort();
        if (JSON.stringify(files) !== JSON.stringify(registered)) {
            throw Error('Unregistered screen rule module: ' + id + '/' + kind);
        }
    }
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
        if (eligible) scopes.push({ ...scope, policy, components: registrationComponents ?? {} });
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
    scopes.forEach(({ tenantId, productId, policy, components }, i) => {
        const p = 'scope.' + i + '.';
        put(p + 'tenant', tenantId);
        put(p + 'product', productId);
        put(p + 'employerRequired', policy.employerRequired);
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
const outputs = {
    'workspace/tenants/catalogue/src/scope-index.ts':
        '/** Generated minimal identity metadata. Do not edit. Run pnpm compile:config. */\nexport default ' +
        JSON.stringify(identity, null, 2) +
        ' as const;\n',
    'workspace/backend/generated/configuration.properties': backendProperties(scopes),
};
const configRoot = new URL('../workspace/tenants/catalogue/src/', import.meta.url);
function rejectJson(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
        if (entry.isDirectory()) rejectJson(url);
        else if (entry.name.endsWith('.json'))
            throw Error('Application configuration JSON is forbidden: ' + url.pathname);
    }
}
rejectJson(configRoot);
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
