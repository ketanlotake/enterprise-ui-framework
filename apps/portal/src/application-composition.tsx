"use client";
import { resolveScreen } from '@company/screen-engine';
import { baseApplication, ApplicationScreen, PaymentSection } from '@company/application';
import { CustomerSection, AddressSection } from '@company/customer';
import { lifeOverride, LifeCoverage, lifeCoverageOptions } from '@company/life';
import { healthOverride, HealthCoverage, healthCoverageOptions } from '@company/health';
import { tenantOverrides, tenantPolicies, combinationOverrides, EmploymentSection as Employment } from '@company/tenants';
import type { AppContext } from '@company/platform-context';
const registry = { customer: CustomerSection, address: AddressSection, payment: PaymentSection, lifeCoverage: LifeCoverage, healthCoverage: HealthCoverage, employment: Employment };
export function ApplicationComposition({ ctx }: {
    ctx: AppContext;
}) {
    const products = { life: { override: lifeOverride, coverageOptions: lifeCoverageOptions }, health: { override: healthOverride, coverageOptions: healthCoverageOptions } };
    const product = products[ctx.productId];
    const policy = { coverageOptions: product.coverageOptions, ...tenantPolicies[ctx.tenantId] };
    const config = resolveScreen(baseApplication, [product.override, tenantOverrides[ctx.tenantId], combinationOverrides[`${ctx.tenantId}:${ctx.productId}`] ?? {}], ['customer', 'address', 'payment', `${ctx.productId}Coverage`, ...(policy.employerRequired ? ['employment'] : [])]);
    return <ApplicationScreen key={`${ctx.tenantId}:${ctx.productId}:${ctx.userId}`} ctx={ctx} config={config} registry={registry} policy={policy}/>;
}
