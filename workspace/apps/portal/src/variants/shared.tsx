"use client";
import type { ComponentType } from 'react';
import { defineSlot, resolveHierarchicalSlot, type SlotEntry } from '@company/screen-engine';
import { defineApplicationVariant, ApplicationWorkflow, type ApplicationVariant } from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { resolveTenantPolicy, resolvePresentation, tenantPath, scopeKey, type AppContext, type ProductId, type TenantId } from '@company/platform-context';
type CoverageComponent = ComponentType<{ options: readonly string[] }>;
export function createProductHost(productId: ProductId, Coverage: CoverageComponent, title: string, coverageTitle: string, coverageLabel: (value: string) => string, overrides: readonly SlotEntry<CoverageComponent>[] = [], productSummary?: ApplicationVariant['productSummary'], productDefaults?: ApplicationVariant['productDefaults'], ProductFields?: ComponentType) {
    const slot = defineSlot('A101.coverage', [{ productId, value: Coverage }, ...overrides]);
    // One per loaded product host; share equivalent immutable functional variants across branches.
    const variants = new Map<CoverageComponent, Map<string, ApplicationVariant>>();
    function resolveVariant(scope: { tenantId: TenantId; productId: ProductId }) {
        if (scope.productId !== productId) throw new Error('Product host scope mismatch');
        const policy = resolveTenantPolicy(scope.tenantId, productId);
        const resolvedTitle = policy.title ?? title;
        const configuration=resolvePresentation(scope.tenantId,productId);
        const key = JSON.stringify([configuration,policy.coverageOptions, policy.employerRequired, policy.submitLabel, resolvedTitle]);
        const selected = resolveHierarchicalSlot(slot, scope, tenantPath(scope.tenantId));
        let componentVariants = variants.get(selected);
        if (!componentVariants) { componentVariants = new Map(); variants.set(selected, componentVariants); }
        const existing = componentVariants.get(key); if (existing) return existing;
        const value = defineApplicationVariant({ Coverage: selected, coverageTitle, coverageLabel, title: resolvedTitle,
            coverageOptions: policy.coverageOptions, employerRequired: policy.employerRequired, productSummary, productDefaults, ProductFields, configuration,
            submitLabel: policy.submitLabel, Extra: policy.employerRequired ? EmploymentSection : undefined });
        componentVariants.set(key, value); return value;
    }
    function ProductHost({ ctx }: { ctx: AppContext }) {
        return <ApplicationWorkflow key={JSON.stringify(scopeKey(ctx))} workspace={ctx} variant={resolveVariant(ctx)}/>;
    }
    return Object.freeze({ ProductHost, resolveVariant });
}
