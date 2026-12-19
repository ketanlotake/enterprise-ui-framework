'use client';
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
    const rows: Record<Panel, readonly (readonly [string, string, string?])[]> = {
        contractor: [
            ['Full name', data.name, 'name'],
            ['Email address', data.email, 'email'],
            ['Address', data.address, 'address'],
        ],
        insured: [['Full name', data.insuredPersonName, 'insuredPersonName']],
        agent: [['Agent code', data.agentCode, 'agentCode']],
        payment: [['Payment frequency', paymentLabel(data.payment), 'payment']],
    };
    return (
        <WorkflowSection
            configId={'section.' + panel}
            {...panelTitles[panel]}
            onEdit={edit ? () => edit('section.' + panel) : undefined}
            disabled={pending}
        >
            <SummaryRows
                rows={[
                    ...rows[panel],
                    ...(variant.panelExtensions?.[panel]?.reviewRows(data) ?? []),
                ]}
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
