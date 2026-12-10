"use client";
import type { ComponentType } from 'react';
import { defineSlot, resolveHierarchicalSlot, type SlotEntry } from '@company/screen-engine';
import { defineApplicationVariant, ApplicationWorkflow, type ApplicationVariant } from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { createConfigurationCache } from '@framework/configuration';
type CoverageComponent = ComponentType<{ options: readonly string[] }>;
export function createProductHost(productId: ProductId, Coverage: CoverageComponent, title: string, coverageTitle: string, coverageLabel: (value: string) => string, overrides: readonly SlotEntry<CoverageComponent>[] = [], productSummary?: ApplicationVariant['productSummary'], productDefaults?: ApplicationVariant['productDefaults'], ProductFields?: ComponentType) {
    const slot = defineSlot('A101.coverage', [{ productId, value: Coverage }, ...overrides]);
    // One per loaded product host; share equivalent immutable functional variants across branches.
    const variants = new Map<CoverageComponent, ReturnType<typeof createConfigurationCache<ApplicationVariant>>>();
    function resolveVariant(scope: { tenantId: TenantId; productId: ProductId },snapshot:ApplicationConfiguration) {
        if (scope.productId !== productId || snapshot.scope.tenantId!==scope.tenantId || snapshot.scope.productId!==scope.productId) throw new Error('Product host scope mismatch');
        const policy = snapshot.policy;
        const resolvedTitle = policy.title ?? title;
        const configuration=snapshot.components;
        const key = JSON.stringify([configuration,policy.coverageOptions, policy.employerRequired, policy.submitLabel, resolvedTitle]);
        const selected = resolveHierarchicalSlot(slot, scope, snapshot.ancestry);
        let componentVariants = variants.get(selected);
        if (!componentVariants) { componentVariants = createConfigurationCache<ApplicationVariant>(()=>true,128); variants.set(selected, componentVariants); }
        return componentVariants(key,()=>defineApplicationVariant({ Coverage: selected, coverageTitle, coverageLabel, title: resolvedTitle,
            coverageOptions: policy.coverageOptions, employerRequired: policy.employerRequired, productSummary, productDefaults, ProductFields, configuration,
            submitLabel: policy.submitLabel, Extra: policy.employerRequired ? EmploymentSection : undefined }));
    }
    function ProductHost({ ctx,configuration }: { ctx: AppContext;configuration:ApplicationConfiguration }) {
        return <ApplicationWorkflow key={JSON.stringify(scopeKey(ctx))} workspace={ctx} variant={resolveVariant(ctx,configuration)} templates={configuration.templates}/>;
    }
    return Object.freeze({ ProductHost, resolveVariant });
}
