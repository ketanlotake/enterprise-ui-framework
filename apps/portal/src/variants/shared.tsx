"use client";
import type { ComponentType } from 'react';
import { defineSlot, resolveSlot, ScreenRuntime } from '@company/screen-engine';
import { defineApplicationVariant, initialScreenDefinition } from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { scopeKey, type AppContext, type ProductId } from '@company/platform-context';
export function createProductHost(productId: ProductId, Coverage: ComponentType, coverageOptions: readonly string[], title: string, coverageTitle: string) {
    const shared = { Coverage, coverageOptions, coverageTitle };
    const slot = defineSlot('initial.productInformation', [
        { productId, value: defineApplicationVariant({ ...shared, title, employerRequired: false, submitLabel: 'Submit application' }) },
        { productId, tenantId: 'beta', value: defineApplicationVariant({ ...shared,
            title: productId === 'health' ? 'Beta health application' : title,
            Extra: EmploymentSection, employerRequired: true, submitLabel: 'Send for review' }) }
    ]);
    function ProductHost({ ctx }: { ctx: AppContext }) {
        if (ctx.productId !== productId) throw new Error('Product host scope mismatch');
        const variant = resolveSlot(slot, ctx);
        return <ScreenRuntime key={JSON.stringify(scopeKey(ctx))} definition={initialScreenDefinition} workspace={ctx} input={variant}/>;
    }
    return Object.freeze({ ProductHost, slot });
}
