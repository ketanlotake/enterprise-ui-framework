import life from './products/life/definition.ts';
import health from './products/health/definition.ts';
import type { ProductDefinition } from './product-contract.ts';
// Only this registration manifest knows the complete product list. No React imports.
export const productRegistrations=Object.freeze({life,health} as const satisfies Record<string,ProductDefinition>);
export type ProductId=keyof typeof productRegistrations;
type RegisteredProduct=(typeof productRegistrations)[ProductId];
type RegisteredComponentId<T>=T extends {readonly componentIds:readonly (infer I extends string)[]}?I:never;
export type ProductComponentId=RegisteredComponentId<RegisteredProduct>;
export type ProductCoverageVariant<T=RegisteredProduct>=T extends {readonly coverageVariants:readonly (infer I extends string)[]}?I:never;
// Enumerating every registered key establishes a complete policy record without a narrowing cast from fromEntries.
const policies={} as Record<ProductId,ProductDefinition['businessRules']>;
for(const id of Object.keys(productRegistrations) as ProductId[])policies[id]=productRegistrations[id].businessRules;
export const productPolicies=Object.freeze(policies);
export function getProductDefinition(id:string):ProductDefinition{
    if(!Object.hasOwn(productRegistrations,id))throw Error('Unknown registered product: '+id);
    return productRegistrations[id as ProductId];
}
