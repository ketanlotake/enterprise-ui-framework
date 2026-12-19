'use client';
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
import type { WorkflowTransition } from '@company/data-access';
import type { ComposedView } from '@workspace/application-model';
import { scopeKey, type AppContext, type ProductId, type TenantId } from '@workspace/scope';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type {
    ActiveScreenConfiguration,
    ApplicationConfiguration,
    ApplicationEntryConfiguration,
} from '@workspace/configuration-types';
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
    const coverageVariants = Object.freeze({ ...definition.coverageVariants });
    const panelExtensions = Object.freeze({ ...definition.panelExtensions });
    function resolveVariant(
        scope: { tenantId: TenantId; productId: ProductId },
        snapshot: ApplicationConfiguration | ApplicationEntryConfiguration,
        active?: ActiveScreenConfiguration,
    ) {
        if (
            scope.productId !== definition.id ||
            snapshot.scope.tenantId !== scope.tenantId ||
            snapshot.scope.productId !== scope.productId
        )
            throw Error('Product host scope mismatch');
        const policy = snapshot.policy;
        const title = policy.title ?? definition.title;
        const screen = active ?? ('screen' in snapshot ? snapshot.screen : undefined);
        const composition: ApplicationVariant['composition'] = screen
            ? { [screen.screenId]: screen.composition }
            : 'composition' in snapshot
              ? snapshot.composition
              : {};
        const configuration =
            screen?.components ?? ('components' in snapshot ? snapshot.components : {});
        const registration = composition[SCREEN_IDS.registration];
        const confirmation = composition[SCREEN_IDS.confirmation];
        const renderer = registration?.find((section) => section.id === 'coverage')?.renderer;
        const Coverage =
            !registration || renderer === 'coverage.' + definition.id
                ? (definition.Coverage ?? DefaultCoverage)
                : renderer && Object.hasOwn(coverageVariants, renderer)
                  ? coverageVariants[renderer]
                  : undefined;
        if (!Coverage) throw Error('Unregistered coverage renderer: ' + renderer);
        const hasInput = registration?.some((section) => section.id === 'section.productFields');
        const hasReview = confirmation?.some((section) => section.id === 'section.productDesign');
        if (
            (registration && hasInput !== Boolean(definition.design)) ||
            (confirmation && hasReview !== Boolean(definition.design))
        )
            throw Error('Product design input/review mismatch');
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
    function ProductHost({
        ctx,
        configuration,
        initialView,
        transitionAction,
    }: {
        ctx: AppContext;
        configuration: ApplicationEntryConfiguration;
        initialView: ComposedView;
        transitionAction: (input: WorkflowTransition) => Promise<unknown>;
    }) {
        return (
            <ApplicationWorkflow
                key={JSON.stringify(scopeKey(ctx))}
                workspace={ctx}
                initialView={initialView}
                transitionAction={transitionAction}
                resolveVariant={(screen) => resolveVariant(ctx, configuration, screen)}
            />
        );
    }
    return Object.freeze({ ProductHost, resolveVariant });
}
