import type { Brand } from '@framework/contracts';
export type { Brand } from '@framework/contracts';
import { screenMetadata } from '#workspace/screen-metadata';
import type { ProductId } from './product-registry.ts';
export type { ProductId } from './product-registry.ts';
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
export type PolicyPatch = {
    coverageOptions?: readonly string[];
    employerRequired?: boolean;
    submitLabel?: string;
    title?: string;
    brand?: Partial<Brand>;
};
export type TenantDefinition = {
    parentId?: string;
    brand?: Partial<Brand>;
    settings?: PolicyPatch;
    products?: Partial<Record<ProductId, PolicyPatch>>;
};
export type TenantCatalogue = {
    version: 'v1';
    products: Record<ProductId, { coverageOptions: readonly string[] }>;
    tenants: Readonly<Record<string, TenantDefinition>>;
};
