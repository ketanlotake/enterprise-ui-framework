import type { ComponentPresentation, TemplatePatch } from '#framework/configuration';
export const templateDefinitions={
    A101:{ids:['registration-two-column','registration-single-column','registration-tabbed'],sections:['section.contractor','section.insured','section.agent','section.payment','section.productFields']},
    A102:{ids:['confirmation-two-column','confirmation-single-column','confirmation-tabbed'],sections:['section.contractor','section.insured','section.agent','section.payment','section.productDesign']},
    A103:{ids:['completion-centered','completion-wide'],sections:[]},
    A104:{ids:['dashboard-standard','dashboard-compact'],sections:[]},
    A105:{ids:['search-stacked','search-side-filter'],sections:[]}
} as const;
export type TemplateScreenId=keyof typeof templateDefinitions;

export type ProductId='life'|'health';
export type Brand={name:string;primary:string;radius:number};
export type PolicyPatch={coverageOptions?:readonly string[];employerRequired?:boolean;submitLabel?:string;title?:string;brand?:Partial<Brand>};
export type TenantDefinition={parentId?:string;brand?:Partial<Brand>;settings?:PolicyPatch;products?:Partial<Record<ProductId,PolicyPatch>>};
export type TenantCatalogue={version:'v1';products:Record<ProductId,{coverageOptions:readonly string[]}>;tenants:Readonly<Record<string,TenantDefinition>>};
export type TemplateSettings={readonly [S in TemplateScreenId]?: Omit<TemplatePatch,'templateId'|'sectionOrder'> & {readonly templateId?:(typeof templateDefinitions)[S]['ids'][number];readonly sectionOrder?:readonly ((typeof templateDefinitions)[S]['sections'][number])[]}};
export type ComponentSettings=Readonly<Partial<Record<`${TemplateScreenId}.${string}`,ComponentPresentation>>>;
export type ScopeSettings={readonly templates?:TemplateSettings;readonly components?:ComponentSettings};
export type ConfigurationLayer=ScopeSettings & {readonly tenantId?:string;readonly productId?:ProductId};
