export type { Brand } from '#framework/contracts/index.ts';
import { screenMetadata } from '#app/screens/catalogue/catalogue.server.ts';
import type { ProductId } from '#app/products/registry.ts';
import type { TenantDefinition } from '#app/tenants/contract.ts';
export type { PolicyPatch, TenantDefinition } from '#app/tenants/contract.ts';
export type { ProductId } from '#app/products/registry.ts';
type Metadata = typeof screenMetadata;
export type TemplateScreenId = keyof Metadata;
type Templates = {
    readonly [S in TemplateScreenId]: {
        readonly ids: Metadata[S]['templates'];
        readonly sections: Metadata[S]['sections'];
    };
};
export const templateDefinitions = Object.freeze(
    Object.fromEntries(
        Object.entries(screenMetadata).map(([id, screen]) => [
            id,
            { ids: screen.templates, sections: screen.sections },
        ]),
    ),
) as Templates;
export type TenantCatalogue = {
    version: 'v1';
    products: Record<ProductId, { coverageOptions: readonly string[] }>;
    tenants: Readonly<Record<string, TenantDefinition>>;
};
