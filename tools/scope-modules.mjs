// Generates the lazy loader index for file-name scopes (ADR-041). The index only lists files;
// it never reads their content. Run through pnpm compile:config; --check fails when stale.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { screenFolders } from './screen-folders.mjs';
import { createScopeVocabulary, parseScopeName } from '../app/configuration/scope-names.ts';
import { tenantDefinitions, tenantGroups } from '../app/tenants/registry.ts';
import { productRegistrations, productGroups } from '../app/products/registry.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const vocabulary = createScopeVocabulary({
    tenants: tenantDefinitions,
    products: Object.keys(productRegistrations),
    tenantGroups,
    productGroups,
});

function scopeFiles(directory) {
    if (!existsSync(directory)) return [];
    const files = readdirSync(directory, { withFileTypes: true });
    for (const entry of files)
        if (!entry.isFile() || !entry.name.endsWith('.ts'))
            throw Error('Only <scope>.ts files belong in ' + directory);
    return files
        .map((entry) => entry.name.slice(0, -3))
        .sort()
        .map((scope) => {
            parseScopeName(scope, vocabulary); // reject unknown tenants, products and groups
            return scope;
        });
}
function subdirectories(directory) {
    if (!existsSync(directory)) return [];
    return readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
}

const screens = screenFolders(root)
    .map(({ name, path }) => ({
        key: name.split('-')[0],
        base: path.slice(root.length) + '/overrides/',
        scopes: scopeFiles(join(path, 'overrides')),
    }))
    .filter(({ scopes }) => scopes.length);
const sections = subdirectories(join(root, 'app/sections'))
    .map((section) => ({
        key: section,
        base: 'app/sections/' + section + '/variants/',
        scopes: scopeFiles(join(root, 'app/sections', section, 'variants')),
    }))
    .filter(({ scopes }) => scopes.length);
const processes = subdirectories(join(root, 'app/processes'))
    .filter((processDefinition) =>
        existsSync(join(root, 'app/processes', processDefinition, 'definition')),
    )
    .map((processDefinition) => ({
        key: processDefinition,
        base: 'app/processes/' + processDefinition + '/definition/variants/',
        scopes: scopeFiles(join(root, 'app/processes', processDefinition, 'definition/variants')),
    }));

function relativeTo(from, path) {
    const rel = posix.relative(from, path);
    return rel.startsWith('.') ? rel : './' + rel;
}
// Relative specifiers: Nx requires relative imports inside one project.
function block(name, type, entries, from) {
    const body = entries
        .map(
            ({ key, base, scopes }) =>
                `${JSON.stringify(key)}: {${scopes
                    .map(
                        (scope) =>
                            `${JSON.stringify(scope)}: () => import(${JSON.stringify(relativeTo(from, base + scope + '.ts'))}),`,
                    )
                    .join('')}},`,
        )
        .join('');
    return `export const ${name} = {${body}} as const satisfies Loaders<${type}>;\n`;
}

const header =
    '/** Generated from file names by pnpm compile:config. Do not edit. See ADR-041. */\n';
const loaders =
    'type Loaders<T> = Readonly<Record<string, Readonly<Record<string, () => Promise<{ default: T }>>>>>;\n';
// Each index lives in the Nx project that owns the lazy modules it lists.
const outputs = {
    'app/screens/catalogue/overrides.generated.ts':
        header +
        "import type { ScreenOverrideModule } from './contracts.ts';\n" +
        loaders +
        block('screenOverrideLoaders', 'ScreenOverrideModule', screens, 'app/screens/catalogue'),
    'app/sections/variants.generated.ts':
        header +
        "import type { SectionVariant } from './contract.ts';\n" +
        loaders +
        block('sectionVariantLoaders', 'SectionVariant', sections, 'app/sections'),
    'app/processes/application/definition/variants.generated.ts':
        header +
        "import type { ProcessVariant } from './process.ts';\n" +
        loaders +
        block(
            'processVariantLoaders',
            'ProcessVariant',
            processes,
            'app/processes/application/definition',
        ),
};
for (const [name, source] of Object.entries(outputs)) {
    const path = join(root, name);
    const options = await prettier.resolveConfig(path);
    const content = await prettier.format(source, { ...options, filepath: path });
    if (process.argv.includes('--check')) {
        if (!existsSync(path) || readFileSync(path, 'utf8') !== content)
            throw Error('Stale generated scope index: ' + name + '; run pnpm compile:config');
    } else writeFileSync(path, content);
}
console.log(
    'Scope index: ' +
        screens.reduce((n, s) => n + s.scopes.length, 0) +
        ' screen overrides, ' +
        sections.reduce((n, s) => n + s.scopes.length, 0) +
        ' section variants, ' +
        processes.reduce((n, s) => n + s.scopes.length, 0) +
        ' process variants.',
);
