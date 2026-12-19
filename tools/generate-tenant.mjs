import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
    addImport,
    camel,
    editSource,
    insertBefore,
    slugPattern,
    writeFormatted,
} from './registry-edit.mjs';

// Usage: pnpm generate:tenant epsilon "Epsilon Insurance"
//        pnpm generate:tenant delta-33 "Delta Branch 33" --parent delta
// A tenant gets app/tenants/<id>/tenant.ts; a sub-tenant becomes one entry in its parent's
// subtenants.ts (ADR-040, ADR-044). Both are added to the tenant registry.
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { parent: { type: 'string' } },
});
const [id, brandName] = positionals;
if (!slugPattern.test(id ?? '') || !brandName?.trim()) {
    console.error(
        'Usage: pnpm generate:tenant epsilon "Epsilon Insurance" [--parent <parent-tenant>]',
    );
    process.exit(1);
}
const { productRegistrations, productGroups } = await import('../app/products/registry.ts');
const { tenantDefinitions, tenantGroups } = await import('../app/tenants/registry.ts');
if ([productRegistrations, productGroups, tenantDefinitions, tenantGroups].some((r) => id in r)) {
    console.error('Name already used by a product, tenant or group: ' + id);
    process.exit(1);
}
const parent = values.parent;
if (parent !== undefined && !(parent in tenantDefinitions)) {
    console.error('Unknown parent tenant: ' + parent);
    process.exit(1);
}
const registry = join(repoRoot, 'app/tenants/registry.ts');
const key = /^[a-z][a-z0-9]*$/.test(id) ? id : `'${id}'`;
const brand = JSON.stringify(brandName.trim());

if (parent === undefined) {
    const dir = join(repoRoot, 'app/tenants', id);
    if (existsSync(dir)) process.exit(1);
    const local = camel(id);
    const source = editSource(registry, [
        [
            'add the tenant import',
            addImport(`import ${local} from './${id}/tenant.ts';`, /\/tenant\.ts';$/),
        ],
        [
            'register the tenant',
            insertBefore(
                'export const tenantDefinitions = Object.freeze({',
                '} as const satisfies',
                `    ${key === id ? id : `${key}: ${local}`},\n`,
            ),
        ],
    ]);
    mkdirSync(dir);
    await writeFormatted(
        join(dir, 'tenant.ts'),
        `import type { TenantDefinition } from '../contract.ts';
export default {
    brand: { name: ${brand} },
} as const satisfies TenantDefinition;
`,
    );
    await writeFormatted(registry, source);
} else {
    // Sub-tenants of one parent share one file; create it and register it on first use.
    const file = join(repoRoot, 'app/tenants', parent, 'subtenants.ts');
    const entry = `    ${key}: { parentId: '${parent}', brand: { name: ${brand} } },\n`;
    if (existsSync(file)) {
        await writeFormatted(
            file,
            editSource(file, [
                [
                    'add the sub-tenant',
                    insertBefore('export default {', '} as const satisfies', entry),
                ],
            ]),
        );
    } else {
        if (!existsSync(join(repoRoot, 'app/tenants', parent, 'tenant.ts'))) {
            console.error('Sub-tenants nest under a tenant that has its own folder: ' + parent);
            process.exit(1);
        }
        const local = camel(parent) + 'Subtenants';
        const source = editSource(registry, [
            [
                'add the sub-tenant import',
                addImport(
                    `import ${local} from './${parent}/subtenants.ts';`,
                    /^import \w+ from '\.\/[^']+\/(tenant|subtenants)\.ts';$/,
                ),
            ],
            [
                'register the sub-tenants',
                insertBefore(
                    'export const tenantDefinitions = Object.freeze({',
                    '} as const satisfies',
                    `    ...${local},\n`,
                ),
            ],
        ]);
        await writeFormatted(
            file,
            `import type { TenantDefinition } from '../contract.ts';
/** ${parent} sub-tenants: one entry each, inheriting from ${parent}. Author only what differs. */
export default {
${entry}} as const satisfies Readonly<Record<string, TenantDefinition>>;
`,
        );
        await writeFormatted(registry, source);
    }
}
console.log(
    `Created tenant ${id}${parent ? ` under ${parent}` : ''}. Next: run pnpm compile:config, ` +
        'grant demo access if needed, update docs/reference/screen-configuration.md and run the checks.',
);
