import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { screenFolders } from './screen-folders.mjs';
import {
    addImport,
    camel,
    editSource,
    insertBefore,
    pascal,
    slugPattern,
    titleCase,
    writeFormatted,
} from './registry-edit.mjs';

// Usage: pnpm generate:screen A106 policy-details policy [--path policies] [--permission customer:read]
// Creates the screen folder and registers it (ADR-044). With --path it also adds a menu entry, the
// portal page renderer and the shell menu label, so the screen opens at /<tenant>/<product>/<path>.
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { path: { type: 'string' }, permission: { type: 'string' } },
});
const [id, name, area] = positionals;
const usage = () => {
    console.error(
        'Usage: pnpm generate:screen A106 policy-details policy [--path policies] [--permission customer:read]',
    );
    process.exit(1);
};
if (
    !/^A[1-9]\d{2,}$/.test(id ?? '') ||
    Number(id.slice(1)) < 101 ||
    !slugPattern.test(name ?? '') ||
    !slugPattern.test(area ?? '') ||
    ['catalogue', 'shared'].includes(area) ||
    (values.path !== undefined && !slugPattern.test(values.path)) ||
    (values.permission !== undefined && values.path === undefined)
)
    usage();
if (screenFolders(repoRoot).some((folder) => folder.name.startsWith(id + '-'))) {
    console.error('Screen ID already allocated');
    process.exit(1);
}
const { PERMISSIONS } = await import('../app/configuration/scope.ts');
const { screenIdentities, screenNavigation } =
    await import('../app/screens/catalogue/identities.ts');
const key = camel(name);
const title = titleCase(name);
const component = pascal(name) + 'Screen';
const folder = id + '-' + name;
if (screenIdentities.some((identity) => identity.key === key)) {
    console.error('Screen key already used: ' + key);
    process.exit(1);
}
if (values.permission !== undefined && !PERMISSIONS.includes(values.permission)) {
    console.error('Unknown permission; use one of ' + PERMISSIONS.join(', '));
    process.exit(1);
}
if (values.path !== undefined && screenNavigation.some((entry) => entry.path === values.path)) {
    console.error('Navigation path already used: ' + values.path);
    process.exit(1);
}
const dir = join(repoRoot, 'app/screens', area, folder);
if (existsSync(dir)) process.exit(1);

// Edit the registries first, so a missing anchor stops before any file is created.
const catalogue = join(repoRoot, 'app/screens/catalogue');
const pending = [
    [
        join(catalogue, 'identities.ts'),
        editSource(join(catalogue, 'identities.ts'), [
            [
                'add the identity import',
                addImport(
                    `import { identity as ${key} } from '../${area}/${folder}/identity.ts';`,
                    /^import \{ identity as /,
                ),
            ],
            [
                'register the identity',
                insertBefore('export const screenIdentities', '] as const);', `    ${key},\n`),
            ],
        ]),
    ],
    [
        join(catalogue, 'catalogue.server.ts'),
        editSource(join(catalogue, 'catalogue.server.ts'), [
            [
                'add the metadata import',
                addImport(
                    `import ${key} from '../${area}/${folder}/configuration.server.ts';`,
                    /configuration\.server\.ts';$/,
                ),
            ],
            [
                'register the metadata',
                insertBefore(
                    'const standaloneMetadata',
                    '});',
                    `    [${key}.identity.id]: ${key},\n`,
                ),
            ],
        ]),
    ],
];
if (values.path !== undefined) {
    const pages = join(repoRoot, 'app/portal/src/screen-pages/index.ts');
    pending.push([
        pages,
        editSource(pages, [
            ['add the page import', addImport(`import ${pascal(name)}Page from './${name}';`)],
            [
                'register the page',
                insertBefore(
                    'export const screenPages',
                    '});',
                    `    ${id}: ${pascal(name)}Page,\n`,
                ),
            ],
        ]),
    ]);
    const shell = join(repoRoot, 'app/shell/index.tsx');
    pending.push([
        shell,
        editSource(shell, [
            [
                'add the English menu label',
                insertBefore('    en: {', '        },', `            ${key}: '${title}',\n`),
            ],
            [
                'add the Japanese menu label',
                insertBefore('    ja: {', '        },', `            ${key}: '${title}',\n`),
            ],
        ]),
    ]);
}

mkdirSync(join(dir, 'client'), { recursive: true });
const order = Math.max(0, ...screenNavigation.map((entry) => entry.order)) + 10;
const navigation =
    values.path === undefined
        ? ''
        : `navigation:{path:'${values.path}',label:'${key}',${values.permission ? `permission:'${values.permission}',` : ''}order:${order}},`;
await writeFormatted(
    join(dir, 'identity.ts'),
    `export const identity={id:'${id}',key:'${key}',name:'${title}',folder:'${folder}',${navigation}} as const;\n`,
);
await writeFormatted(
    join(dir, 'configuration.server.ts'),
    `import {identity} from './identity.ts';\nimport {defineScreenMetadata} from '../../catalogue/contracts.ts';\nexport default defineScreenMetadata({identity,screenActions:{START:{handler:'noInitialization',loading:'none'}} as const,templates:['dashboard-standard','dashboard-compact'] as const,sections:[] as const,componentIds:['screen'] as const,productComponents:{}});\n`,
);
await writeFormatted(
    join(dir, 'client', 'screen.tsx'),
    `'use client';
import { defineScreen, noInitialization, ScreenRuntime } from '#framework/screen-engine/index.ts';
import { PageTemplate, ScreenRenderer } from '#app/templates/index.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import type { AppContext } from '#app/configuration/scope.ts';
import type { PageConfiguration } from '#app/configuration/snapshot.ts';
function Content() {
    return <PageTemplate title="${title}"><p>Implement business screen here.</p></PageTemplate>;
}
export const definition = defineScreen({ id: SCREEN_IDS.${key}, Component: Content, START: noInitialization });
export function ${component}({ ctx, configuration }: { ctx: AppContext; configuration: PageConfiguration }) {
    return (
        <ScreenRenderer configuration={configuration}>
            <ScreenRuntime definition={definition} workspace={ctx} input={configuration.screenActions} />
        </ScreenRenderer>
    );
}
`,
);
await writeFormatted(
    join(dir, 'client', 'project.json'),
    JSON.stringify({
        name: 'screen-' + id.toLowerCase(),
        sourceRoot: `app/screens/${area}/${folder}/client`,
        projectType: 'library',
        tags: ['scope:domain', 'type:feature', 'owner:development'],
        targets: {
            lint: {
                executor: 'nx:run-commands',
                options: { command: `eslint app/screens/${area}/${folder}/client` },
            },
        },
    }),
);
if (values.path !== undefined) {
    const authorize = values.permission
        ? `requirePermission(tenant, product, '${values.permission}')`
        : 'requireContext(tenant, product)';
    await writeFormatted(
        join(repoRoot, 'app/portal/src/screen-pages', name + '.tsx'),
        `import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { resolvePageConfiguration } from '../composition/configuration';
import { ${values.permission ? 'requirePermission' : 'requireContext'} } from '../access/context';
import { TenantProductLayout } from '../composition/tenant-product-layout';
import { ${component} } from '#app/screens/${area}/${folder}/client/screen.tsx';
import { toBrowserContext } from '#app/configuration/scope.ts';
export default async function ${pascal(name)}Page({ params }: { params: Promise<{ tenant: string; product: string }> }) {
    const { tenant, product } = await params;
    const authorizedContext = await ${authorize};
    const browserContext = toBrowserContext(authorizedContext);
    return (
        <TenantProductLayout context={browserContext}>
            <${component} ctx={browserContext} configuration={await resolvePageConfiguration(authorizedContext, SCREEN_IDS.${key})} />
        </TenantProductLayout>
    );
}
`,
    );
}
for (const [path, source] of pending) await writeFormatted(path, source);
console.log(
    `Created ${dir} and registered it${values.path ? ` at /<tenant>/<product>/${values.path}` : ''}.\n` +
        'Next: choose the template, add docs/screens/' +
        id +
        '.md, run pnpm compile:config and the checks.',
);
