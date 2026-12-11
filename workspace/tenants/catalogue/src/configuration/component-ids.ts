/** Stable presentation IDs currently implemented by common and registered product adapters. */
import { productRegistrations, type ProductComponentId } from './product-registry.ts';
function ids<S extends string,P extends string,K extends string>(screen:S,prefix:P,names:readonly K[]):readonly `${S}.${P}.${K}`[]{
    return names.map(name=>`${screen}.${prefix}.${name}` as const);
}
const partyFields=['name','email','address','insuredPersonName','agentCode','payment'] as const;
const partySections=['contractor','insured','agent','payment'] as const;
export const componentIds=Object.freeze([
    'A101.screen','A102.screen','A103.screen','A104.screen','A105.screen',
    'A101.layout','A102.layout','A101.card.policy','A102.card.policy','A103.card.policy',
    ...ids('A101','section',partySections),
    ...ids('A102','section',partySections),
    ...ids('A102','section',['contractor.edit','insured.edit','agent.edit','payment.edit']),
    ...ids('A101','field',[...partyFields,'coverage','employer']),
    ...ids('A102','row',partyFields),
    ...ids('A101','action',['clear','next']),
    ...ids('A102','action',['back','submit','editProduct','backToCompletion']),
    'A102.field.confirmed','A103.message.success','A103.action.details','A104.section.workspace',
    'A105.field.filter','A105.column.name','A105.column.email',
    ...Object.values(productRegistrations).flatMap<ProductComponentId>(product=>'componentIds' in product?product.componentIds:[])
] as const);
export type ComponentId=(typeof componentIds)[number];
const registry:ReadonlySet<string>=new Set(componentIds);
export function assertComponentId(id:string):asserts id is ComponentId{
    if(!registry.has(id))throw Error('Unknown component ID: '+id);
}
