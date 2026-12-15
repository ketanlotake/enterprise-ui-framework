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
import type { ProductPresentation, PremiumCalculationService } from '@workspace/application-model';
import type { ComponentConfiguration } from '@framework/configuration';
import { useCallback, type ReactNode } from 'react';
import { scopeKey, type AppContext, type ProductId } from '@workspace/scope';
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
    function ProductUiProvider({
        ctx,
        presentation,
        initialView,
        transitionAction,
        calculatePremium,
    }: {
        ctx: AppContext;
        presentation: ProductPresentation;
        initialView: ReactNode;
        transitionAction: (input: WorkflowTransition) => Promise<unknown>;
        calculatePremium?: PremiumCalculationService;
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
                    calculatePremium={calculatePremium}
                />
            </ProductBindingProvider>
        );
    }
    return Object.freeze({ ProductUiProvider, bindVariant });
}
