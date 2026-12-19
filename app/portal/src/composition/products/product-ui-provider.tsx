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
} from '#app/processes/application/client/ApplicationWorkflow.tsx';
import { EmploymentSection } from '#app/tenants/extensions/index.tsx';
import type { WorkflowTransition, WorkflowViewCheckpoint } from '#app/data-access/index.ts';
import type {
    ProductPresentation,
    PremiumCalculationService,
} from '#app/processes/application/model.tsx';
import type { ComponentConfiguration } from '#framework/configuration/index.ts';
import type { ApplicationProcess } from '#app/processes/application/definition/process.ts';
import type { ScreenNext } from '#app/processes/application/definition/rules.ts';
import { useCallback, type ReactNode } from 'react';
import { scopeKey, type AppContext, type ProductId } from '#app/configuration/scope.ts';
type ProductUiScope = Readonly<Pick<AppContext, 'tenantId' | 'productId'>>;

/** Product-local executable registration; only the selected lazy host imports its implementations. */
export interface ProductUiDefinition {
    readonly id: ProductId;
    readonly title: string;
    readonly coverageTitle: string;
    readonly coverageLabel: ApplicationVariant['coverageLabel'];
    readonly Coverage?: CoverageComponent;
    readonly coverageVariants?: Readonly<Record<string, CoverageComponent>>;
    readonly design?: ProductDesign;
    readonly panelExtensions?: PanelExtensions | ((scope: ProductUiScope) => PanelExtensions);
    readonly defaults?: ApplicationVariant['productDefaults'];
    readonly validate?: ProductValidation;
}
export function createProductUiProvider(definition: ProductUiDefinition) {
    const DefaultCoverage: CoverageComponent = ({ options }) => (
        <StandardCoverage options={options} label={definition.coverageLabel} />
    );
    const coverageVariants = Object.freeze({ ...definition.coverageVariants });
    function bindVariant(
        scope: ProductUiScope,
        policy: ProductPresentation,
        configuration: ComponentConfiguration,
        renderer?: string,
    ) {
        if (scope.productId !== definition.id) throw Error('Product UI binding scope mismatch');
        // Scope-aware extensions are paired for input/review, selected once per binding.
        const extensions = definition.panelExtensions;
        const panelExtensions = Object.freeze({
            ...(typeof extensions === 'function' ? extensions(scope) : extensions),
        });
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
        initialCheckpoint,
        transitionAction,
        calculatePremium,
        processDefinition,
        next,
    }: {
        ctx: AppContext;
        presentation: ProductPresentation;
        initialView: ReactNode;
        initialCheckpoint?: WorkflowViewCheckpoint;
        transitionAction: (input: WorkflowTransition) => Promise<unknown>;
        calculatePremium?: PremiumCalculationService;
        processDefinition?: ApplicationProcess;
        next: ScreenNext;
    }) {
        const { tenantId, productId } = ctx;
        const bind = useCallback(
            (configuration: ComponentConfiguration, renderer?: string) =>
                bindVariant({ tenantId, productId }, presentation, configuration, renderer),
            [tenantId, productId, presentation],
        );
        if (ctx.productId !== definition.id) throw Error('Product UI provider scope mismatch');
        return (
            <ProductBindingProvider value={bind}>
                <ApplicationWorkflow
                    key={JSON.stringify([scopeKey(ctx), initialCheckpoint?.workflowId])}
                    workspace={ctx}
                    initialView={initialView}
                    initialCheckpoint={initialCheckpoint}
                    transitionAction={transitionAction}
                    calculatePremium={calculatePremium}
                    processDefinition={processDefinition}
                    next={next}
                />
            </ProductBindingProvider>
        );
    }
    return Object.freeze({ ProductUiProvider, bindVariant });
}
