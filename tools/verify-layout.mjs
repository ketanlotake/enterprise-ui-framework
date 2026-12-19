import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { screenFolders } from './screen-folders.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const aliases = JSON.parse(readFileSync(join(root, 'tsconfig.base.json'), 'utf8')).compilerOptions
    .paths;
const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );
// Exactly two wildcard aliases: #framework/* and #app/*; the specifier names the file path.
const expectedAliases = { '#framework/*': ['framework/*'], '#app/*': ['app/*'] };
if (JSON.stringify(aliases) !== JSON.stringify(expectedAliases))
    throw Error('Only the #framework/* and #app/* path aliases are allowed');
const resolveAlias = (spec) => {
    for (const [alias, [target]] of Object.entries(aliases)) {
        const prefix = alias.slice(0, -1);
        if (spec.startsWith(prefix))
            return join(root, target.slice(0, -1) + spec.slice(prefix.length));
    }
};
const productRoot = join(root, 'app/products');
const productNames = readdirSync(productRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(productRoot, e.name, 'definition.ts')))
    .map((e) => e.name);
const tenantNames = walk(join(root, 'app/tenants'))
    .filter((p) => p.endsWith('/tenant.ts'))
    .map((p) => dirname(p).split('/').at(-1));
// Sub-tenants are entries of one subtenants.ts file per parent tenant.
for (const path of walk(join(root, 'app/tenants')).filter((p) => p.endsWith('/subtenants.ts')))
    for (const match of readFileSync(path, 'utf8').matchAll(/^\s+'([a-z0-9-]+)':/gm))
        tenantNames.push(match[1]);
const scopeNames = new Set([...productNames, ...tenantNames]);
const forbidden = new Set([
    ...scopeNames,
    'lifeDesign',
    'agentCode',
    'insuredPersonName',
    'employerRequired',
]);
for (const path of walk(join(root, 'framework')).filter((p) => /\.[cm]?tsx?$/.test(p))) {
    const source = readFileSync(path, 'utf8');
    // Known registered identifiers may not leak into platform source literals.
    for (const match of source.matchAll(/['"`]([^'"\x60\r\n]+)['"`]/g)) {
        const literal = match[1];
        if (forbidden.has(literal) || /^A\d{3}(?:\.|$)/.test(literal))
            throw Error(
                'Business identifier in generic framework: ' +
                    relative(root, path) +
                    ' -> ' +
                    literal,
            );
    }
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) {
        const spec = match[1];
        const target = resolveAlias(spec)
            ? resolveAlias(spec)
            : spec.startsWith('.')
              ? resolve(dirname(path), spec)
              : undefined;
        if (target && relative(join(root, 'framework'), target).startsWith('..'))
            throw Error('Framework must not import app: ' + relative(root, path) + ' -> ' + spec);
    }
}
// Runtime shared modules must not select behavior using registered product/tenant literals.
const sharedPaths = [
    'app/configuration/catalogue/composition.ts',
    'app/configuration/catalogue/policy.ts',
    'app/configuration/catalogue/screen-resolver.ts',
    'app/configuration/manager.ts',
    'app/portal/src/composition/products/product-ui-provider.tsx',
    'app/processes/application/model.tsx',
    'app/processes/application/sections.ts',
    'app/processes/application/client/ApplicationWorkflow.tsx',
    'app/templates/registry.tsx',
    'app/templates/layouts.tsx',
    'app/templates/WorkflowLayout.tsx',
    'app/data-access/index.ts',
    'app/data-access/server.ts',
    'backend/src/main/java/com/example/enterprise/ApplicationService.java',
    'backend/src/main/java/com/example/enterprise/AccessService.java',
    'backend/src/main/java/com/example/enterprise/CustomerRepository.java',
];
for (const path of sharedPaths) {
    const source = readFileSync(join(root, path), 'utf8');
    for (const match of source.matchAll(/['"`]([^'"\x60\r\n]+)['"`]/g)) {
        const literal = match[1];
        if (scopeNames.has(literal) || literal === 'lifeDesign')
            throw Error('Product/tenant identifier in shared runtime: ' + path + ' -> ' + literal);
    }
}
if (!existsSync(join(root, 'app/templates/registry.tsx')))
    throw Error('Business screen templates must belong to app/templates');
if (existsSync(join(root, 'framework/layout-primitives/WorkflowLayout.tsx')))
    throw Error('Insurance workflow template must belong to app');
const ids = screenFolders(root).map(({ name }) => name.split('-')[0]);
if (ids.length !== new Set(ids).size) throw Error('Duplicate screen folder ID');
console.log('Verified framework import direction, alias targets and unique screen folder IDs.');
