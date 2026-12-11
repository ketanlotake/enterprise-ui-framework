import type { CompositionOperation, CompositionRegistry, ComponentPresentation, TemplatePatch } from '#framework/configuration';
export interface ProductScreenDefinition {
    readonly registry:CompositionRegistry;
    readonly requiredSections:readonly string[];
    readonly operations:readonly CompositionOperation[];
}
export interface ProductDefinition {
    readonly businessRules:{readonly coverageOptions:readonly string[]};
    readonly componentIds:readonly string[];
    /** Product-wide defaults are owned by the same definition as its policy. Scope IDs are verified by the catalogue compiler. */
    readonly presentation?: Readonly<{
        templates?: Readonly<Record<string,TemplatePatch>>;
        components?: Readonly<Record<string,ComponentPresentation>>;
    }>;
    readonly screens:Readonly<Record<string,ProductScreenDefinition>>;
}
