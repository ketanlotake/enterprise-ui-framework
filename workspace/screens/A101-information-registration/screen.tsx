"use client";
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '../catalogue';
import { FormProvider, type UseFormReturn } from 'react-hook-form';
import type { BaseSyntheticEvent } from 'react';
import { WorkflowFrame, WorkflowColumns, WorkflowSection, WorkflowActions } from '@company/screen-templates';
import { AppButton } from '@company/design-system';
import { Alert, Box } from '@mui/material';
import { CustomerSection, AddressSection, InsuredPersonInformation, AgentInformation } from '@company/customer';
import { PaymentSection, applicationDefaults } from '../application-workflow/src/model';
import { RegistrationPolicy, panelTitles, initialPanels, type Panel } from '../application-workflow/src/sections';
type Input = { methods: UseFormReturn<ApplicationInput>; variant: ApplicationVariant; panels: Record<Panel,boolean>; invalid: boolean; initialSection?:string; review: (event?: BaseSyntheticEvent) => Promise<void>; openPanel: (panel:Panel)=>void; setInvalid:(value:boolean)=>void; setPanels:(value:Record<Panel,boolean>)=>void };
export function RegistrationScreen({ input }: ScreenProps<Input,AppContext>) {
    const { methods, variant, panels, invalid, initialSection, review, openPanel, setInvalid, setPanels } = input;
    return <WorkflowFrame step={1} title="Information Registration" subtitle="Enter the required information to apply for insurance.">
        <FormProvider {...methods}>
            <Box component="form" noValidate onSubmit={review}>
                <WorkflowColumns revealAll={invalid} initialSection={initialSection} sections={[{id:'section.contractor',label:panelTitles.contractor.title,node:<WorkflowSection configId="section.contractor" {...panelTitles.contractor} open={panels.contractor} onToggle={() => openPanel('contractor')}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0,1fr) minmax(0,1fr)' }, gap: 2, '& > :first-of-type': { gridColumn: '1 / -1' } }}><CustomerSection/><AddressSection/></Box>
                    </WorkflowSection>},{id:'section.insured',label:panelTitles.insured.title,node:<WorkflowSection configId="section.insured" {...panelTitles.insured} open={panels.insured} onToggle={() => openPanel('insured')}><InsuredPersonInformation/></WorkflowSection>},{id:'section.agent',label:panelTitles.agent.title,node:<WorkflowSection configId="section.agent" {...panelTitles.agent} open={panels.agent} onToggle={() => openPanel('agent')}><AgentInformation/></WorkflowSection>},{id:'section.payment',label:panelTitles.payment.title,node:<WorkflowSection configId="section.payment" {...panelTitles.payment} open={panels.payment} onToggle={() => openPanel('payment')}><PaymentSection/></WorkflowSection>},...(variant.ProductFields?[{id:'section.productFields',label:'Product Design',node:<variant.ProductFields/>}]:[])]} aside={<RegistrationPolicy control={methods.control} variant={variant}/>}/>
                {invalid && <Alert severity="error" sx={{ mt: 2 }}>Please complete or correct the required fields before continuing.</Alert>}
                <WorkflowActions>
                    <AppButton configId="action.clear" configurableVisibility variant="outlined" type="button" onClick={() => { methods.reset(applicationDefaults(variant)); setInvalid(false); setPanels(initialPanels(variant)); }}>Clear</AppButton>
                    <AppButton configId="action.next" type="submit">Next: Confirmation →</AppButton>
                </WorkflowActions>
            </Box>
        </FormProvider>
    </WorkflowFrame>;
}
export const registrationDefinition = defineScreen({id:SCREEN_IDS.registration,Component:RegistrationScreen});
