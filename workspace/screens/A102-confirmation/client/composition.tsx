'use client';
import { AppButton } from '@company/design-system';
import {
    WorkflowSection,
    PolicyCard,
    SummaryRows,
} from '@company/screen-templates';
import type { ApplicationInput } from '@company/data-access';
import type { ApplicationVariant } from '@workspace/application-model';
import { panelTitles, type Panel } from '@workspace/application-sections';
import { createContext, useContext } from 'react';

const paymentLabel = (value: ApplicationInput['payment']) =>
    value === 'annual' ? 'Annual' : 'Monthly';

export function ConfirmationPolicy({
    variant,
    data,
    onEdit,
    disabled,
}: {
    variant: ApplicationVariant;
    data: Readonly<ApplicationInput>;
    onEdit?: () => void;
    disabled?: boolean;
}) {
    return (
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
function reviewPanel(panel: Panel, { variant, data, edit, pending }: ReviewSectionInput) {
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
    return {
        label: panelTitles[panel].title,
        node: (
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
        ),
    };
}
function reviewDesign({ variant, data, edit, pending }: ReviewSectionInput) {
    const design = variant.design?.review;
    if (!design) throw Error('Product review required');
    return {
        label: design.label,
        node: (
            <WorkflowSection
                configId="section.productDesign"
                title={design.label}
                icon="shield"
                onEdit={edit ? () => edit('section.productFields') : undefined}
                disabled={pending}
            >
                <SummaryRows rows={design.rows(data)} />
            </WorkflowSection>
        ),
    };
}
export function ReviewPanel({ panel }: { panel: Panel }) {
    return reviewPanel(panel, useReviewSections()).node;
}
export function ReviewDesign() {
    return reviewDesign(useReviewSections()).node;
}

