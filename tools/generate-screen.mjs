import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { screenFolders } from './screen-folders.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
async function writeFormatted(path, source) {
    const options = await prettier.resolveConfig(path);
    writeFileSync(path, await prettier.format(source, { ...options, filepath: path }));
}
const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const [id, name, area] = process.argv.slice(2);
const root = join(repoRoot, 'app/screens', area ?? '');
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
if (
    !/^A[1-9]\d{2,}$/.test(id ?? '') ||
    Number(id.slice(1)) < 101 ||
    !slug.test(name ?? '') ||
    !slug.test(area ?? '') ||
    ['catalogue', 'shared'].includes(area)
) {
    console.error('Usage: pnpm generate:screen A106 policy-details policy');
    process.exit(1);
}
if (screenFolders(repoRoot).some((folder) => folder.name.startsWith(id + '-'))) {
    console.error('Screen ID already allocated');
    process.exit(1);
}
const key = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const dir = join(root, id + '-' + name);
if (existsSync(dir)) process.exit(1);
mkdirSync(dir, { recursive: true });
const clientDir = join(dir, 'client');
mkdirSync(clientDir);
await writeFormatted(
    join(clientDir, 'screen.tsx'),
    `"use client";\nimport { defineScreen, noInitialization, type ScreenProps } from '#framework/screen-engine/index.ts';\nimport { PageTemplate } from '#app/templates/index.tsx';\nimport { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';\nfunction Screen({}: ScreenProps<undefined>) { return <PageTemplate title="${name}"><p>Implement business screen here.</p></PageTemplate>; }\nexport const definition=defineScreen({id:SCREEN_IDS.${key},Component:Screen,START:noInitialization});\n`,
);
await writeFormatted(
    join(clientDir, 'project.json'),
    JSON.stringify({
        name: 'screen-' + id.toLowerCase(),
        sourceRoot: 'app/screens/' + area + '/' + id + '-' + name + '/client',
        projectType: 'library',
        tags: ['scope:domain', 'type:feature', 'owner:development'],
        targets: {
            lint: {
                executor: 'nx:run-commands',
                options: {
                    command: 'eslint app/screens/' + area + '/' + id + '-' + name + '/client',
                },
            },
        },
    }),
);
const title = name
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
await writeFormatted(
    join(dir, 'identity.ts'),
    `export const identity={id:'${id}',key:'${key}',name:'${title}',folder:'${id}-${name}'} as const;\n`,
);
await writeFormatted(
    join(dir, 'configuration.server.ts'),
    `import {identity} from './identity.ts';\nimport {defineScreenMetadata} from '../../catalogue/contracts.ts';\nexport default defineScreenMetadata({identity,screenActions:{START:{handler:'noInitialization',loading:'none'}} as const,templates:['dashboard-standard','dashboard-compact'] as const,sections:[] as const,componentIds:['screen'] as const,productComponents:{}});\n`,
);
console.log(
    'Created ' +
        dir +
        ' with local configuration. Add the identity and metadata reference to the owning journey/route assembly, choose the correct template, authorize the route and document the screen.',
);
