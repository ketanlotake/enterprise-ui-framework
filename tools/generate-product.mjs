import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addImport, editSource, insertBefore, writeFormatted } from './registry-edit.mjs';

// Usage: pnpm generate:product travel "Travel insurance"
// Creates app/products/<id>/definition.ts, registers it, and adds its lazy UI provider (ADR-044).
// The product then inherits the standard A101-A103 journey; add overrides/<id>.ts files only for
// what differs.
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const [id, title] = process.argv.slice(2);
if (!/^[a-z][a-z0-9]*$/.test(id ?? '') || !title?.trim()) {
    console.error('Usage: pnpm generate:product travel "Travel insurance"');
    process.exit(1);
}
const { productRegistrations, productGroups } = await import('../app/products/registry.ts');
const { tenantDefinitions, tenantGroups } = await import('../app/tenants/registry.ts');
// Scope names in override file names must stay unambiguous (ADR-041).
if ([productRegistrations, productGroups, tenantDefinitions, tenantGroups].some((r) => id in r)) {
    console.error('Name already used by a product, tenant or group: ' + id);
    process.exit(1);
}
const dir = join(repoRoot, 'app/products', id);
if (existsSync(dir)) process.exit(1);
const registry = join(repoRoot, 'app/products/registry.ts');
const entry = join(repoRoot, 'app/portal/src/composition/application-workflow-entry.tsx');
const pending = [
    [
        registry,
        editSource(registry, [
            [
                'add the definition import',
                addImport(`import ${id} from './${id}/definition.ts';`, /\/definition\.ts';$/),
            ],
            [
                'register the product',
                (source) =>
                    source.replace(
                        /export const productRegistrations = Object\.freeze\(\{ ([^}]*) \}/,
                        (_, names) =>
                            `export const productRegistrations = Object.freeze({ ${names}, ${id} }`,
                    ),
            ],
        ]),
    ],
    [
        entry,
        editSource(entry, [
            [
                'register the lazy UI provider',
                insertBefore(
                    'const productProviders = {',
                    '} satisfies Record<ProductId',
                    `    ${id}: () => import('./products/${id}'),\n`,
                ),
            ],
        ]),
    ],
];
mkdirSync(dir);
await writeFormatted(
    join(dir, 'definition.ts'),
    `import type { ProductDefinition } from '../contract.ts';
/** Data-only product metadata. Standard A101–A103 journey is inherited. */
export default {
    businessRules: { coverageOptions: ['standard'] },
} as const satisfies ProductDefinition;
`,
);
await writeFormatted(
    join(repoRoot, 'app/portal/src/composition/products', id + '.tsx'),
    `'use client';
import { createProductUiProvider } from './product-ui-provider';
export const ${id}Ui = createProductUiProvider({
    id: '${id}',
    title: ${JSON.stringify(title.trim() + ' application')},
    coverageTitle: ${JSON.stringify(title.trim() + ' coverage')},
    coverageLabel: (value) => value,
});
export default ${id}Ui.ProductUiProvider;
`,
);
for (const [path, source] of pending) await writeFormatted(path, source);
console.log(
    `Created product ${id}. Next: set its coverage options and allowedTenants in ${dir}/definition.ts, ` +
        'run pnpm compile:config, add docs/products/' +
        id +
        '.md and run the checks.',
);
