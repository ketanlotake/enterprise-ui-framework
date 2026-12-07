import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const [product,name]=process.argv.slice(2);
if(!['life','health'].includes(product)||!name||!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) { console.error('Usage: pnpm generate:screen life policy-details');process.exit(1); }
const component=name.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
const dir=resolve(root,'libs/products',product,'src/screens',name);
if(existsSync(dir)){console.error('Screen already exists');process.exit(1);}
mkdirSync(dir,{recursive:true});
writeFileSync(join(dir,`${component}.tsx`),`"use client";
import {PageTemplate} from '@company/screen-templates';
export function ${component}(){return <PageTemplate title="${component}"><p>Implement feature here.</p></PageTemplate>;}
`);
writeFileSync(join(dir,'index.ts'),`export * from './${component}';
`);
writeFileSync(join(dir,`${component}.test.tsx`),`import {test,expect} from 'vitest';
import {render,screen} from '@testing-library/react';
import {${component}} from './${component}';
test('renders screen',()=>{render(<${component}/>);expect(screen.getByRole('heading',{name:'${component}'})).toBeVisible();});
`);
console.log('Created '+dir+'; expose via product public API, register route, and enforce permissions.');
