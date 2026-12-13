// Input: Authored tenant, product and screen metadata; optional --check flag.
// Flow: Validate catalogue and scope combinations; derive minimal generated outputs; write or compare.
// Output: Generated scope index and backend properties, or a verification failure.

import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { SCREEN_IDS } from '../workspace/screens/metadata/identities.ts';
const fieldPrefix = SCREEN_IDS.registration + '.field.';
import {
    screenMetadata,
    screenIdentities,
} from '../workspace/screens/metadata/catalogue.server.ts';
// Discovery validates author-owned descriptors; it does not generate registries.
const screenRoot = new URL('../workspace/screens/', import.meta.url);
const metadataRoot = new URL('./metadata/', screenRoot);
const folders = readdirSync(screenRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^A\d+-/.test(e.name))
    .map((e) => e.name)
    .sort();
const descriptors = readdirSync(metadataRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^A\d+-/.test(e.name))
    .map((e) => e.name)
    .sort();
const identities = screenIdentities.map((x) => x.folder).sort();
if (
    JSON.stringify(folders) !== JSON.stringify(descriptors) ||
    JSON.stringify(folders) !== JSON.stringify(identities)
)
    throw Error('Screen folders, identities and metadata must match');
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
import { compositionDefinitions } from '../workspace/tenants/catalogue/src/configuration/composition-contracts.ts';
import { resolveApplicationComposition } from '../workspace/tenants/catalogue/src/configuration/composition.ts';
import { templateDefinitions } from '../workspace/tenants/catalogue/src/configuration/contracts.ts';
import { resolvePolicy } from '../workspace/tenants/catalogue/src/configuration/policy.ts';
import { configurationForScreen } from '../workspace/tenants/catalogue/src/configuration/layers.ts';
import {
    createHierarchy,
    resolveComponentConfiguration,
    resolveTemplateConfiguration,
    selectScopedLayers,
} from '../framework/configuration/src/index.ts';
const catalogue = tenantCatalogue,
    hierarchy = createHierarchy(catalogue.tenants),
    products = Object.keys(catalogue.products);
const productTenants = buildProductTenantRestrictions(hierarchy.ids, productRegistrations);
// Validate every authored scope and component before resolving eligible screens.
for (const [id, descriptor] of Object.entries(screenMetadata)) {
    configurationForScreen(id); // includes duplicate scope detection
    for (const product of Object.keys(descriptor.productComponents))
        if (!products.includes(product))
            throw Error('Unknown component product: ' + id + '/' + product);
    for (const patch of descriptor.overrides) {
        const { tenantId, productId } = patch;
        if (
            (tenantId !== undefined && !hierarchy.has(tenantId)) ||
            (productId !== undefined && !products.includes(productId))
        )
            throw Error('Unknown configuration scope: ' + id);
        for (const local of Object.keys(patch.components ?? {}))
            assertComponentId(id + '.' + local);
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
        resolveApplicationComposition(scope, ancestry);
        const eligible = productAllowsTenant(productTenants, tenantId, productId);
        let registrationComponents;
        for (const [id, def] of Object.entries(templateDefinitions)) {
            const index = configurationForScreen(id);
            const components = resolveComponentConfiguration(
                selectScopedLayers(index.components, scope, ancestry),
                scope,
                ancestry,
            );
            if (id === SCREEN_IDS.registration) registrationComponents = components;
            resolveTemplateConfiguration(
                selectScopedLayers(index.templates, scope, ancestry),
                scope,
                ancestry,
                id,
                def.ids[0],
                def.ids,
                def.sections,
            );
            if (eligible) count++;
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
