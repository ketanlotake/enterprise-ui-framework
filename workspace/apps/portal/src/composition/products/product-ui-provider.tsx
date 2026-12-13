'use client';
import {
    defineApplicationVariant,
    StandardCoverage,
    ApplicationWorkflow,
    ProductBindingProvider,
    type ApplicationVariant,
    type CoverageComponent,
    type ProductDesign,
    type PanelExtensions,
    type ProductValidation,
} from '@company/application';
import { EmploymentSection } from '@company/tenants';
import type { WorkflowTransition } from '@company/data-access';
import type { ProductPresentation } from '@workspace/application-model';
import type { ComponentConfiguration } from '@framework/configuration';
import { useCallback, type ReactNode } from 'react';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { ApplicationConfiguration } from '@workspace/configuration-types';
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
export function createProductUiProvider(definition: ProductUiDefinition) {
    const DefaultCoverage: CoverageComponent = ({ options }) => (
        <StandardCoverage options={options} label={definition.coverageLabel} />
    );
    const coverageVariants = Object.freeze({ ...definition.coverageVariants });
    const panelExtensions = Object.freeze({ ...definition.panelExtensions });
    function bindVariant(
        policy: ProductPresentation,
        configuration: ComponentConfiguration,
        renderer?: string,
        composition: ApplicationVariant['composition'] = {},
    ) {
        const title = policy.title ?? definition.title;
        const Coverage =
            !renderer || renderer === 'coverage.' + definition.id
                ? (definition.Coverage ?? DefaultCoverage)
                : renderer && Object.hasOwn(coverageVariants, renderer)
                  ? coverageVariants[renderer]
                  : undefined;
        if (!Coverage) throw Error('Unregistered coverage renderer: ' + renderer);
        return defineApplicationVariant({
            composition,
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
        });
    }
    /** Whole-catalogue parity helper for tests; never called by the browser journey. */
    function resolveVariant(
        scope: { tenantId: TenantId; productId: ProductId },
        snapshot: ApplicationConfiguration,
    ) {
        if (
            scope.productId !== definition.id ||
            snapshot.scope.tenantId !== scope.tenantId ||
            snapshot.scope.productId !== scope.productId
        )
            throw Error('Product UI provider scope mismatch');
        const registration = snapshot.composition[SCREEN_IDS.registration];
        const confirmation = snapshot.composition[SCREEN_IDS.confirmation];
        if (
            registration.some((section) => section.id === 'section.productFields') !==
                Boolean(definition.design) ||
            confirmation.some((section) => section.id === 'section.productDesign') !==
                Boolean(definition.design)
        )
            throw Error('Product design input/review mismatch');
        return bindVariant(
            snapshot.policy,
            snapshot.components,
            registration.find((section) => section.id === 'coverage')?.renderer,
            snapshot.composition,
        );
    }

    function ProductUiProvider({
        ctx,
        presentation,
        initialView,
        transitionAction,
    }: {
        ctx: AppContext;
        presentation: ProductPresentation;
        initialView: ReactNode;
        transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    }) {
        const bind = useCallback(
            (configuration: ComponentConfiguration, renderer?: string) =>
                bindVariant(presentation, configuration, renderer),
            [presentation],
        );
        if (ctx.productId !== definition.id) throw Error('Product UI provider scope mismatch');
        return (
            <ProductBindingProvider value={bind}>
                <ApplicationWorkflow
                    key={JSON.stringify(scopeKey(ctx))}
                    workspace={ctx}
                    initialView={initialView}
                    transitionAction={transitionAction}
                />
            </ProductBindingProvider>
        );
    }
    return Object.freeze({ ProductUiProvider, resolveVariant });
}
