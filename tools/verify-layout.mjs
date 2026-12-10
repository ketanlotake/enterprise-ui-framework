import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const aliases=JSON.parse(readFileSync(join(root,'tsconfig.base.json'),'utf8')).compilerOptions.paths;
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
for(const [alias,targets] of Object.entries(aliases)) for(const target of targets) if(!existsSync(join(root,target))) throw Error('Missing alias '+alias);
for(const path of walk(join(root,'framework')).filter(p=>/\.[cm]?tsx?$/.test(p))){
    const source=readFileSync(path,'utf8');
    for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)){
        const spec=match[1];
        const target=aliases[spec]?.[0] ? resolve(root,aliases[spec][0]) : spec.startsWith('.')?resolve(dirname(path),spec):undefined;
        if(target && relative(join(root,'framework'),target).startsWith('..')) throw Error('Framework must not import workspace: '+relative(root,path)+' -> '+spec);
    }
}
if(!aliases['@company/screen-templates']?.[0]?.startsWith('workspace/screen-templates/')||!aliases['@workspace/screen-templates']?.[0]?.startsWith('workspace/screen-templates/'))throw Error('Business template aliases must resolve to workspace');
if(existsSync(join(root,'framework/screen-templates/src/WorkflowLayout.tsx')))throw Error('Insurance workflow template must belong to workspace');
const ids=readdirSync(join(root,'workspace/screens')).filter(n=>/^A\d+-/.test(n)).map(n=>n.split('-')[0]);
if(ids.length!==new Set(ids).size)throw Error('Duplicate screen folder ID');
console.log('Verified framework import direction, alias targets and unique screen folder IDs.');
