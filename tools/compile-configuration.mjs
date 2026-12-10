import {readFileSync,writeFileSync} from 'node:fs';
import {tenantCatalogue,configurationLayers} from '../workspace/tenants/catalogue/src/configuration/index.ts';
import {templateDefinitions} from '../workspace/tenants/catalogue/src/configuration/contracts.ts';
import {createHierarchy,resolveComponentConfiguration,resolveTemplateConfiguration} from '../framework/configuration/src/index.ts';
const catalogue=tenantCatalogue;
const hierarchy=createHierarchy(catalogue.tenants), products=Object.keys(catalogue.products);
const templates=[],components=[],seen=new Set();
for(const layer of configurationLayers){
    const {tenantId,productId}=layer;
    if(tenantId!==undefined&&!hierarchy.has(tenantId)||productId!==undefined&&!products.includes(productId))throw Error('Unknown configuration scope');
    const key=JSON.stringify([tenantId??null,productId??null]);
    if(seen.has(key))throw Error('Duplicate configuration scope '+key);seen.add(key);
    const scope={...(tenantId?{tenantId}:{}),...(productId?{productId}:{})};
    if(layer.templates){for(const screen of Object.keys(layer.templates))if(!Object.hasOwn(templateDefinitions,screen))throw Error('Unknown template screen '+screen);templates.push({...scope,screens:layer.templates});}
    if(layer.components){for(const id of Object.keys(layer.components))if(!Object.hasOwn(templateDefinitions,id.split('.')[0]))throw Error('Unknown component screen '+id);components.push({...scope,components:layer.components});}
}
let count=0;
for(const tenantId of hierarchy.ids)for(const productId of products){
    const ancestry=hierarchy.path(tenantId),scope={tenantId,productId};
    const base=catalogue.products[productId].coverageOptions;
    for(const id of ancestry){
        const tenant=catalogue.tenants[id];
        for(const patch of [tenant.settings,tenant.products?.[productId]])if(patch?.coverageOptions&&(!patch.coverageOptions.length||new Set(patch.coverageOptions).size!==patch.coverageOptions.length||patch.coverageOptions.some(x=>!base.includes(x))))throw Error('Invalid coverage '+id+'/'+productId);
        for(const key of Object.keys(tenant.products??{}))if(!products.includes(key))throw Error('Unknown tenant product '+key);
    }
    resolveComponentConfiguration(components,scope,ancestry);
    for(const [id,def] of Object.entries(templateDefinitions)){resolveTemplateConfiguration(templates,scope,ancestry,id,def.ids[0],def.ids,def.sections);count++;}
}
const indexed=layers=>Object.fromEntries(layers.map(layer=>[JSON.stringify([layer.tenantId??null,layer.productId??null]),layer]));
const outputs={
    'tenant-catalog.json':catalogue,'component-config.json':components,'template-config.json':templates,
    'scope-index.json':{version:catalogue.version,products,tenants:Object.fromEntries(Object.entries(catalogue.tenants).map(([id,t])=>[id,t.parentId?{parentId:t.parentId}:{}]))},
    'configuration-index.json':{templates:indexed(templates),components:indexed(components)}
};
for(const [name,value] of Object.entries(outputs)){
    const target=new URL('../workspace/tenants/catalogue/src/'+name,import.meta.url),content=JSON.stringify(value,null,2)+'\n';
    if(process.argv.includes('--check')){if(readFileSync(target,'utf8')!==content)throw Error('Stale generated configuration: '+name+'; run pnpm compile:config');}
    else writeFileSync(target,content);
}
console.log('Configuration validated: '+count+' screen scopes; '+Object.keys(outputs).length+' generated artifacts.');
