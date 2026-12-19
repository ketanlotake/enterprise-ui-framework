import life from './life/definition.ts';
import health from './health/definition.ts';
import type { ProductDefinition } from './contract.ts';
// Only this registration manifest knows the complete product list. No React imports.
export const productRegistrations = Object.freeze({ life, health } as const satisfies Record<
    string,
    ProductDefinition
>);
export type ProductId = keyof typeof productRegistrations;
/** Named product groups; a group name can be used as an override or variant file scope. */
export const productGroups: Readonly<Record<string, readonly ProductId[]>> = Object.freeze({});
// Enumerating every registered key establishes a complete policy record without a narrowing cast from fromEntries.
const policies = {} as Record<ProductId, ProductDefinition['businessRules']>;
for (const id of Object.keys(productRegistrations) as ProductId[])
    policies[id] = productRegistrations[id].businessRules;
export const productPolicies = Object.freeze(policies);
export function getProductDefinition(id: string): ProductDefinition {
    if (!Object.hasOwn(productRegistrations, id)) throw Error('Unknown registered product: ' + id);
    return productRegistrations[id as ProductId];
}
