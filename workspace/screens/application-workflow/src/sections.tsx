"use client";
import { useWatch, type Control } from 'react-hook-form';
import { Stack } from '@mui/material';
import { AppButton } from '@company/design-system';
import { WorkflowSection, PolicyCard, SummaryRows, type SectionIcon, type TemplateSection } from '@company/screen-templates';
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
export const initialPanels = (variant?:ApplicationVariant): Record<Panel, boolean> => {
    const base:Record<Panel,boolean>={contractor:true,insured:false,agent:false,payment:false};
    for(const key of panelIds){const expanded=variant?.configuration?.['A101.section.'+key]?.expanded;if(expanded!==undefined)base[key]=expanded;}
    return base;
};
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
        {onEdit && <AppButton configId="action.editProduct" variant="text" type="button" onClick={onEdit} disabled={disabled} sx={{ minHeight: 44, mt: 1 }}>Edit product information</AppButton>}
    </PolicyCard>;
}
export function reviewSectionItems({ data, edit, pending, extra }: { data: Readonly<ApplicationInput>; edit?: (panel: Panel) => void; pending: boolean; extra?:React.ReactNode }):TemplateSection[] {
    const rows: Record<Panel, readonly (readonly [string, string, string?])[]> = {
        contractor: [['Full name', data.name,'name'], ['Email address', data.email,'email'], ['Address', data.address,'address']],
        insured: [['Full name', data.insuredPersonName,'insuredPersonName']],
        agent: [['Agent code', data.agentCode,'agentCode']],
        payment: [['Payment frequency', paymentLabel(data.payment),'payment']],
    };
    return [...panelIds.map(panel=>({id:'section.'+panel,label:panelTitles[panel].title,node:<WorkflowSection configId={`section.${panel}`} {...panelTitles[panel]} onEdit={edit ? () => edit(panel) : undefined} disabled={pending}><SummaryRows rows={rows[panel]}/></WorkflowSection>})),...(extra?[{id:'section.productDesign',label:'Product Design Details',node:extra}]:[])];
}
