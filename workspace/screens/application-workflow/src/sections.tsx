'use client';
// Input: Variant, panel state, form values or confirmation snapshot.
// Flow: Build policy content and paired input/review sections; materialize the composition plan.
// Output: Panel defaults and ordered section content for registration and confirmation.

import { useWatch, type Control } from 'react-hook-form';
import { Stack } from '@mui/material';
import { AppButton } from '@company/design-system';
import {
    WorkflowSection,
    PolicyCard,
    SummaryRows,
    type SectionIcon,
    type TemplateSection,
} from '@company/screen-templates';
import type { ApplicationInput } from '@company/data-access';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { ApplicationVariant, ApplicationPanel } from './model';
import { materializeComposition } from '@framework/configuration';
import type { ReactNode } from 'react';
export type Panel = ApplicationPanel;
export const panelTitles: Record<Panel, { title: string; icon: SectionIcon }> = {
    contractor: { title: 'Contractor Information', icon: 'person' },
    insured: { title: 'Insured Person Information', icon: 'people' },
    agent: { title: 'Agent Information', icon: 'agent' },
    payment: { title: 'Payment Information', icon: 'payment' },
};
const panelIds = Object.keys(panelTitles) as Panel[];
export const initialPanels = (variant?: ApplicationVariant): Record<Panel, boolean> => {
    const base: Record<Panel, boolean> = {
        contractor: true,
        insured: false,
        agent: false,
        payment: false,
    };
    for (const key of panelIds) {
        const expanded =
            variant?.configuration?.[SCREEN_IDS.registration + '.section.' + key]?.expanded;
        if (expanded !== undefined) base[key] = expanded;
    }
    return base;
};
const paymentLabel = (value: ApplicationInput['payment']) =>
    value === 'annual' ? 'Annual' : 'Monthly';

/** Only this card subscribes to the coverage field; typing in other sections does not update it. */
export function RegistrationPolicy({
    control,
    variant,
}: {
    control: Control<ApplicationInput>;
    variant: ApplicationVariant;
}) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { Coverage, Extra } = variant;
    return (
        <PolicyCard
            title={variant.title}
            subtitle={variant.coverageTitle}
            valueLabel="Selected coverage"
            value={coverage ? variant.coverageLabel(coverage) : 'Not selected'}
        >
            <Stack spacing={2}>
                <Coverage options={variant.coverageOptions} />
                {Extra && <Extra />}
            </Stack>
        </PolicyCard>
    );
}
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
export function reviewSectionItems({
    variant,
    data,
    edit,
    pending,
}: {
    variant: ApplicationVariant;
    data: Readonly<ApplicationInput>;
    edit?: (sectionId: string) => void;
    pending: boolean;
}): TemplateSection[] {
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
    const renderPanel = (panel: Panel) => ({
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
    });
    const design = variant.design?.review;
    const productRenderers = design
        ? {
              [variant.composition[SCREEN_IDS.confirmation].find(
                  (section) => section.id === 'section.productDesign',
              )!.renderer]: () => ({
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
              }),
          }
        : {};
    return materializeComposition(
        variant.composition[SCREEN_IDS.confirmation].filter((section) => section.id !== 'coverage'),
        {
            ...productRenderers,
            contractor: () => renderPanel('contractor'),
            insured: () => renderPanel('insured'),
            agent: () => renderPanel('agent'),
            payment: () => renderPanel('payment'),
        } satisfies Record<string, () => { label: string; node: ReactNode }>,
    );
}
