'use client';
import type { BrowserScreenConfiguration } from '#app/configuration/snapshot.ts';
import { prepareSections } from '#app/templates/prepare-sections.ts';
import { AppButton } from '#framework/design-system/index.tsx';
import {
    WorkflowSection,
    PolicyCard,
    SummaryRows,
    ConfiguredSummary,
} from '#app/templates/index.tsx';
import { Stack } from '@mui/material';
import type { ConfiguredSummaryField } from '#framework/configuration/index.ts';
import type { ApplicationInput } from '#app/data-access/index.ts';
import {
    premiumCalculationKey,
    useWorkflowSession,
    type ApplicationVariant,
} from '#app/processes/application/model.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { panelTitles, type Panel } from '#app/processes/application/sections.ts';
import { createContext, useContext } from 'react';
import { confirmationCommonComponents } from '#app/screens/application/A102-confirmation/components/common.ts';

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
function ReviewDesign() {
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

export function renderConfirmationSections(screen: BrowserScreenConfiguration<'A102'>) {
    return prepareSections(screen, 'coverage', ({ id, renderer }) => {
        if (Object.hasOwn(panelTitles, renderer)) {
            const panel = renderer as Panel;
            return { id, label: panelTitles[panel].title, node: <ReviewPanel panel={panel} /> };
        }
        if (id === 'section.productDesign')
            return { id, label: 'Product Design Details', node: <ReviewDesign /> };
        throw Error('Unregistered confirmation renderer: ' + renderer);
    });
}
