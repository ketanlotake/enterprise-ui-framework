'use client';
// Input: Product UI definition, active scope and resolved application configuration.
// Flow: Validate scope, select registered renderers, check input/review pairing, cache variant.
// Output: ProductHost and resolveVariant; the host renders ApplicationWorkflow.

import {
    defineApplicationVariant,
    StandardCoverage,
    ApplicationWorkflow,
    type ApplicationVariant,
    type CoverageComponent,
    type ProductDesign,
    type PanelExtensions,
    type ProductValidation,
} from '@company/application';
import { EmploymentSection } from '@company/tenants';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
import { createConfigurationCache } from '@framework/configuration';
/** Product-local executable registration; only the selected lazy host imports its implementations. */
export interface ProductUiDefinition {
    readonly id: ProductId;
    readonly title: string;
    readonly coverageTitle: string;
    readonly coverageLabel: ApplicationVariant['coverageLabel'];
    readonly Coverage?: CoverageComponent;
    readonly coverageVariants?: Readonly<Record<string, CoverageComponent>>;
    readonly design?: ProductDesign;
    readonly panelExtensions?: PanelExtensions;
    readonly defaults?: ApplicationVariant['productDefaults'];
    readonly validate?: ProductValidation;
}
export function createProductHost(definition: ProductUiDefinition) {
    const DefaultCoverage: CoverageComponent = ({ options }) => (
        <StandardCoverage options={options} label={definition.coverageLabel} />
    );
    const variants = createConfigurationCache<ApplicationVariant>(() => true, 128);
    const coverageVariants = Object.freeze({ ...definition.coverageVariants });
    const panelExtensions = Object.freeze({ ...definition.panelExtensions });
    // Resolve only the selected product and scope; never mix snapshots.
    function resolveVariant(
        scope: { tenantId: TenantId; productId: ProductId },
        snapshot: ApplicationConfiguration,
    ) {
        if (
            scope.productId !== definition.id ||
            snapshot.scope.tenantId !== scope.tenantId ||
            snapshot.scope.productId !== scope.productId
        )
            throw Error('Product host scope mismatch');
        const policy = snapshot.policy,
            title = policy.title ?? definition.title,
            configuration = snapshot.components;
        const renderer = snapshot.composition[SCREEN_IDS.registration].find(
            (section) => section.id === 'coverage',
        )?.renderer;
        const Coverage =
            renderer === 'coverage.' + definition.id
                ? (definition.Coverage ?? DefaultCoverage)
                : renderer && Object.hasOwn(coverageVariants, renderer)
                  ? coverageVariants[renderer]
                  : undefined;
        if (!Coverage) throw Error('Unregistered coverage renderer: ' + renderer);
        const hasInput = snapshot.composition[SCREEN_IDS.registration].some(
            (section) => section.id === 'section.productFields',
        );
        const hasReview = snapshot.composition[SCREEN_IDS.confirmation].some(
            (section) => section.id === 'section.productDesign',
        );
        if (hasInput !== Boolean(definition.design) || hasReview !== Boolean(definition.design))
            throw Error('Product design input/review mismatch');
        // Cache executable variants by the configuration values they depend on.
        const key = JSON.stringify([
            snapshot.composition,
            configuration,
            policy.coverageOptions,
            policy.employerRequired,
            policy.submitLabel,
            title,
        ]);
        return variants(key, () =>
            defineApplicationVariant({
                composition: snapshot.composition,
                Coverage,
                coverageTitle: definition.coverageTitle,
                coverageLabel: definition.coverageLabel,
                title,
                coverageOptions: policy.coverageOptions,
                employerRequired: policy.employerRequired,
                design: definition.design,
                panelExtensions,
                productDefaults: definition.defaults,
                validateProduct: definition.validate,
                configuration,
                submitLabel: policy.submitLabel,
                Extra: policy.employerRequired ? EmploymentSection : undefined,
            }),
        );
    }
    function ProductHost({
        ctx,
        configuration,
    }: {
        ctx: AppContext;
        configuration: ApplicationConfiguration;
    }) {
        return (
            <ApplicationWorkflow
                key={JSON.stringify(scopeKey(ctx))}
                workspace={ctx}
                variant={resolveVariant(ctx, configuration)}
                templates={configuration.templates}
            />
        );
    }
    return Object.freeze({ ProductHost, resolveVariant });
}
