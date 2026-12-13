// Input: CLI screen ID and name.
// Flow: Validate arguments; derive identity and paths; write formatted starter files.
// Output: New screen and metadata scaffold.

import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
async function writeFormatted(path, source) {
    const options = await prettier.resolveConfig(path);
    writeFileSync(path, await prettier.format(source, { ...options, filepath: path }));
}
const root = fileURLToPath(new URL('../workspace/screens/', import.meta.url));
const [id, name] = process.argv.slice(2);
if (
    !/^A[1-9]\d{2,}$/.test(id ?? '') ||
    Number(id.slice(1)) < 101 ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name ?? '')
) {
    console.error('Usage: pnpm generate:screen A106 policy-details');
    process.exit(1);
}
if (readdirSync(root).some((n) => n.startsWith(id + '-'))) {
    console.error('Screen ID already allocated');
    process.exit(1);
}
const key = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const dir = join(root, id + '-' + name);
if (existsSync(dir)) process.exit(1);
mkdirSync(dir);
await writeFormatted(
    join(dir, 'screen.tsx'),
    `"use client";\nimport { defineScreen, noInitialization, type ScreenProps } from '@company/screen-engine';\nimport { PageTemplate } from '@workspace/screen-templates';\nimport { SCREEN_IDS } from '#workspace/screen-identities';\nfunction Screen({}: ScreenProps<undefined>) { return <PageTemplate title="${name}"><p>Implement business screen here.</p></PageTemplate>; }\nexport const definition=defineScreen({id:SCREEN_IDS.${key},Component:Screen,START:noInitialization});\n`,
);
const metadataDir = join(root, 'metadata', id + '-' + name);
mkdirSync(metadataDir, { recursive: true });
const title = name
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
await writeFormatted(
    join(metadataDir, 'identity.ts'),
    `export const identity={id:'${id}',key:'${key}',name:'${title}',folder:'${id}-${name}'} as const;\n`,
);
await writeFormatted(
    join(metadataDir, 'metadata.server.ts'),
    `import {identity} from './identity.ts';\nimport {defineScreenMetadata} from '../contracts.ts';\nexport default defineScreenMetadata({identity,templates:['dashboard-standard','dashboard-compact'] as const,sections:[] as const,componentIds:['screen'] as const,productComponents:{},overrides:[]});\n`,
);
console.log(
    'Created ' +
        dir +
        ' and local metadata. Add the identity and metadata reference to the owning journey/route assembly, choose the correct template, authorize the route and document the screen.',
);
