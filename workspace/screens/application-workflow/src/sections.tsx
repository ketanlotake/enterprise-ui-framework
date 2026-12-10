"use client";
import { useWatch, type Control } from 'react-hook-form';
import { Button, Stack } from '@mui/material';
import { WorkflowSection, PolicyCard, SummaryRows, type SectionIcon } from '@company/screen-templates';
import type { ApplicationInput } from '@company/data-access';
import type { ApplicationVariant } from './model';
export type Panel = 'contractor' | 'insured' | 'agent' | 'payment';
export const panelTitles: Record<Panel, { title: string; icon: SectionIcon }> = {
    contractor: { title: 'Contractor Information', icon: 'person' },
    insured: { title: 'Insured Person Information', icon: 'people' },
    agent: { title: 'Agent Information', icon: 'agent' },
    payment: { title: 'Payment Information', icon: 'payment' },
};
const panelIds = Object.keys(panelTitles) as Panel[];
export const initialPanels = (): Record<Panel, boolean> => ({ contractor: true, insured: false, agent: false, payment: false });
const paymentLabel = (value: ApplicationInput['payment']) => value === 'annual' ? 'Annual' : 'Monthly';

/** Only this card subscribes to the coverage field; typing in other sections does not update it. */
export function RegistrationPolicy({ control, variant }: { control: Control<ApplicationInput>; variant: ApplicationVariant }) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { Coverage, Extra } = variant;
    return <PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={coverage ? variant.coverageLabel(coverage) : 'Not selected'}>
        <Stack spacing={2}><Coverage options={variant.coverageOptions}/>{Extra && <Extra/>}</Stack>
    </PolicyCard>;
}
export function ConfirmationPolicy({ variant, data, onEdit, disabled }: { variant: ApplicationVariant; data: Readonly<ApplicationInput>; onEdit?: () => void; disabled?: boolean }) {
    return <PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={variant.coverageLabel(data.coverage)}>
        <SummaryRows rows={[["Payment frequency", paymentLabel(data.payment)], ...(!variant.ProductFields ? variant.productSummary?.(data) ?? [] : []), ...(variant.employerRequired ? [['Employer', data.employer ?? ''] as const] : [])]}/>
        {onEdit && <Button type="button" onClick={onEdit} disabled={disabled} sx={{ minHeight: 44, mt: 1 }}>Edit product information</Button>}
    </PolicyCard>;
}
export function ReviewSections({ data, edit, pending }: { data: Readonly<ApplicationInput>; edit?: (panel: Panel) => void; pending: boolean }) {
    const rows: Record<Panel, readonly (readonly [string, string])[]> = {
        contractor: [['Full name', data.name], ['Email address', data.email], ['Address', data.address]],
        insured: [['Full name', data.insuredPersonName]],
        agent: [['Agent code', data.agentCode]],
        payment: [['Payment frequency', paymentLabel(data.payment)]],
    };
    return <>{panelIds.map(panel => <WorkflowSection key={panel} configId={`section.${panel}`} {...panelTitles[panel]} onEdit={edit ? () => edit(panel) : undefined} disabled={pending}><SummaryRows rows={rows[panel]}/></WorkflowSection>)}</>;
}
