'use client';
import type { ScreenConfiguration } from '@workspace/configuration-types';
import type { TemplateSection } from '@company/screen-templates';
import { prepareSections } from '@workspace/prepare-sections';
import { AppButton } from '@company/design-system';
import {
    WorkflowSection,
    PolicyCard,
    SummaryRows,
    ConfiguredSummary,
} from '@company/screen-templates';
import { Stack } from '@mui/material';
import type { ConfiguredSummaryField } from '@framework/configuration';
import type { ApplicationInput } from '@company/data-access';
import {
    premiumCalculationKey,
    useWorkflowSession,
    type ApplicationVariant,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { panelTitles, type Panel } from '@workspace/application-sections';
import { createContext, useContext } from 'react';
import { confirmationCommonComponents } from '#workspace/confirmation-components';

const paymentLabel = (value: ApplicationInput['payment']) =>
    value === 'annual' ? 'Annual' : 'Monthly';

export function ConfirmationCoverageSummary({
    variant,
    data,
    onEdit,
    disabled,
    summaryFields,
}: {
    variant: ApplicationVariant;
    data: Readonly<ApplicationInput>;
    onEdit?: () => void;
    disabled?: boolean;
    summaryFields?: readonly ConfiguredSummaryField[];
}) {
    const { premiumCalculation } = useWorkflowSession(SCREEN_IDS.confirmation);
    const result =
        premiumCalculation?.status === 'ready' &&
        premiumCalculation.inputKey === premiumCalculationKey(data)
            ? premiumCalculation.result
            : undefined;
    return (
        <Stack spacing={2}>
            <PolicyCard
                title={variant.title}
                subtitle={variant.coverageTitle}
                valueLabel="Selected coverage"
                value={variant.coverageLabel(data.coverage)}
            >
                <SummaryRows
                    rows={[
                        ['Payment frequency', paymentLabel(data.payment)],
                        ...(variant.employerRequired
                            ? [['Employer', data.employer ?? ''] as const]
                            : []),
                    ]}
                />
                {onEdit && (
                    <AppButton
                        configId="action.editProduct"
                        variant="text"
                        type="button"
                        onClick={onEdit}
                        disabled={disabled}
                        sx={{ minHeight: 44, mt: 1 }}
                    >
                        Edit product information
                    </AppButton>
                )}
            </PolicyCard>
            {!!summaryFields?.length && (
                <ConfiguredSummary
                    title="Policy summary"
                    fields={summaryFields}
                    data={result}
                    message={
                        result
                            ? 'Calculated values from registration.'
                            : 'No calculated policy details.'
                    }
                />
            )}
        </Stack>
    );
}
type ReviewSectionInput = {
    variant: ApplicationVariant;
    data: Readonly<ApplicationInput>;
    edit?: (sectionId: string) => void;
    pending: boolean;
};
const ReviewSectionContext = createContext<ReviewSectionInput | null>(null);
export const ReviewSectionProvider = ReviewSectionContext.Provider;
function useReviewSections() {
    const value = useContext(ReviewSectionContext);
    if (!value) throw Error('Review section provider required');
    return value;
}
export function ReviewPanel({ panel }: { panel: Panel }) {
    const { variant, data, edit, pending } = useReviewSections();
    const rows = confirmationCommonComponents[panel].children.map(
        ({ label, field }) =>
            [label, field === 'payment' ? paymentLabel(data[field]) : data[field], field] as const,
    );
    return (
        <WorkflowSection
            configId={'section.' + panel}
            {...panelTitles[panel]}
            onEdit={edit ? () => edit('section.' + panel) : undefined}
            disabled={pending}
        >
            <SummaryRows
                rows={[...rows, ...(variant.panelExtensions?.[panel]?.reviewRows(data) ?? [])]}
            />
        </WorkflowSection>
    );
}
export function ReviewDesign() {
    const { variant, data, edit, pending } = useReviewSections();
    const design = variant.design?.review;
    if (!design) throw Error('Product review required');
    return (
        <WorkflowSection
            configId="section.productDesign"
            title={design.label}
            icon="shield"
            onEdit={edit ? () => edit('section.productFields') : undefined}
            disabled={pending}
        >
            <SummaryRows rows={design.rows(data)} />
        </WorkflowSection>
    );
}

export function renderConfirmationSections(screen: ScreenConfiguration<'A102'>) {
    const sections: TemplateSection[] = [...screen.commonComponents, ...screen.dynamicComponents]
        .sort((a, b) => a.position - b.position)
        .filter(({ id }) => id !== 'coverage')
        .map(({ id, renderer }) => {
            if (Object.hasOwn(panelTitles, renderer)) {
                const panel = renderer as Panel;
                return { id, label: panelTitles[panel].title, node: <ReviewPanel panel={panel} /> };
            }
            if (id === 'section.productDesign')
                return { id, label: 'Product Design Details', node: <ReviewDesign /> };
            throw Error('Unregistered confirmation renderer: ' + renderer);
        });
    return prepareSections(screen.screenId, sections, screen.template, screen.components);
}
