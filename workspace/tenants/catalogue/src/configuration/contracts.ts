import type { ComponentPresentation, TemplatePatch } from '#framework/configuration';
import { compositionSectionIds, type CompositionSettings } from './composition-contracts.ts';
import type { ComponentId } from './component-ids.ts';
export const templateDefinitions={
    A101:{ids:['registration-two-column','registration-single-column','registration-tabbed'],sections:compositionSectionIds('A101')},
    A102:{ids:['confirmation-two-column','confirmation-single-column','confirmation-tabbed'],sections:compositionSectionIds('A102')},
    A103:{ids:['completion-centered','completion-wide'],sections:[]},
    A104:{ids:['dashboard-standard','dashboard-compact'],sections:[]},
    A105:{ids:['search-stacked','search-side-filter'],sections:[]}
} as const;
export type TemplateScreenId=keyof typeof templateDefinitions;

import type { ProductId } from './product-registry.ts';
export type { ProductId } from './product-registry.ts';
export type Brand={name:string;primary:string;radius:number};
export type PolicyPatch={coverageOptions?:readonly string[];employerRequired?:boolean;submitLabel?:string;title?:string;brand?:Partial<Brand>};
export type TenantProductSettings=PolicyPatch & {readonly presentation?:ScopeSettings};
export type TenantDefinition={parentId?:string;brand?:Partial<Brand>;settings?:PolicyPatch;presentation?:ScopeSettings;products?:Partial<Record<ProductId,TenantProductSettings>>};
export type TenantCatalogue={version:'v1';products:Record<ProductId,{coverageOptions:readonly string[]}>;tenants:Readonly<Record<string,TenantDefinition>>};
export type TemplateSettings={readonly [S in TemplateScreenId]?: Omit<TemplatePatch,'templateId'|'sectionOrder'> & {readonly templateId?:(typeof templateDefinitions)[S]['ids'][number];readonly sectionOrder?:readonly ((typeof templateDefinitions)[S]['sections'][number])[]}};
export type ComponentSettings=Readonly<Partial<Record<ComponentId,ComponentPresentation>>>;
export type ScopeSettings={readonly templates?:TemplateSettings;readonly components?:ComponentSettings;readonly composition?:CompositionSettings};
export type ConfigurationLayer=ScopeSettings & {readonly tenantId?:string;readonly productId?:ProductId};
