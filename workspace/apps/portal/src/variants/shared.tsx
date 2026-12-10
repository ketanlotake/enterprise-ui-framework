"use client";
import type { ComponentType } from 'react';
import { defineApplicationVariant, ApplicationWorkflow, type ApplicationVariant } from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import type { ApplicationConfiguration, CoverageRendererId } from '@workspace/configuration-types';
import { createConfigurationCache } from '@framework/configuration';
type CoverageComponent = ComponentType<{ options: readonly string[] }>;
export function createProductHost(productId: ProductId, coverageRenderers: Readonly<Partial<Record<CoverageRendererId,CoverageComponent>>>, title: string, coverageTitle: string, coverageLabel: (value: string) => string, productSummary?: ApplicationVariant['productSummary'], productDefaults?: ApplicationVariant['productDefaults'], ProductFields?: ComponentType) {
    // One per loaded product host; share equivalent immutable functional variants across branches.
    const variants = createConfigurationCache<ApplicationVariant>(()=>true,128);
    function resolveVariant(scope: { tenantId: TenantId; productId: ProductId },snapshot:ApplicationConfiguration) {
        if (scope.productId !== productId || snapshot.scope.tenantId!==scope.tenantId || snapshot.scope.productId!==scope.productId) throw new Error('Product host scope mismatch');
        const policy = snapshot.policy;
        const resolvedTitle = policy.title ?? title;
        const configuration=snapshot.components;
        const renderer = snapshot.composition.A101.find(section=>section.id==='coverage')?.renderer;
        const selected = renderer && Object.hasOwn(coverageRenderers,renderer) ? coverageRenderers[renderer as CoverageRendererId] : undefined;
        if(!selected)throw Error('Unregistered coverage renderer: '+renderer);
        const key = JSON.stringify([snapshot.composition,configuration,policy.coverageOptions,policy.employerRequired,policy.submitLabel,resolvedTitle]);
        return variants(key,()=>defineApplicationVariant({ composition:snapshot.composition, Coverage: selected, coverageTitle, coverageLabel, title: resolvedTitle,
            coverageOptions: policy.coverageOptions, employerRequired: policy.employerRequired, productSummary, productDefaults, ProductFields, configuration,
            submitLabel: policy.submitLabel, Extra: policy.employerRequired ? EmploymentSection : undefined }));
    }
    function ProductHost({ ctx,configuration }: { ctx: AppContext;configuration:ApplicationConfiguration }) {
        return <ApplicationWorkflow key={JSON.stringify(scopeKey(ctx))} workspace={ctx} variant={resolveVariant(ctx,configuration)} templates={configuration.templates}/>;
    }
    return Object.freeze({ ProductHost, resolveVariant });
}
