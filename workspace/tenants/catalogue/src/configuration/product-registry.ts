import life from './products/life/definition.ts';
import health from './products/health/definition.ts';
import type { ProductDefinition } from './product-contract.ts';
// Only this registration manifest knows the complete product list. No React imports.
export const productRegistrations=Object.freeze({life,health} as const satisfies Record<string,ProductDefinition>);
export type ProductId=keyof typeof productRegistrations;
type RegisteredProduct=(typeof productRegistrations)[ProductId];
export type ProductComponentId=RegisteredProduct['componentIds'][number];
export const productPolicies=Object.fromEntries(Object.entries(productRegistrations).map(([id,def])=>[id,def.businessRules])) as Record<ProductId,ProductDefinition['businessRules']>;
export function getProductDefinition(id:string):ProductDefinition{
    if(!Object.hasOwn(productRegistrations,id))throw Error('Unknown registered product: '+id);
    return productRegistrations[id as ProductId];
}
