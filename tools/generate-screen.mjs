import { mkdirSync,writeFileSync,existsSync,readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../workspace/screens/',import.meta.url));
const [id,name]=process.argv.slice(2);
if(!/^A[1-9]\d{2,}$/.test(id??'') || Number(id.slice(1))<101 || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name??'')) {console.error('Usage: pnpm generate:screen A106 policy-details');process.exit(1);}
if(readdirSync(root).some(n=>n.startsWith(id+'-'))) {console.error('Screen ID already allocated');process.exit(1);}
const dir=join(root,id+'-'+name);
if(existsSync(dir)) process.exit(1);
mkdirSync(dir);
writeFileSync(join(dir,'screen.tsx'),`"use client";\nimport { defineScreen, noInitialization, type ScreenProps } from '@company/screen-engine';\nimport { PageTemplate } from '@workspace/screen-templates';\nfunction Screen({}: ScreenProps<undefined>) { return <PageTemplate title="${name}"><p>Implement business screen here.</p></PageTemplate>; }\nexport const definition=defineScreen({id:'${id}',Component:Screen,START:noInitialization});\n`);
console.log('Created '+dir+'; register catalogue entry, template definition, authorized route and numbered screen documentation before release.');
