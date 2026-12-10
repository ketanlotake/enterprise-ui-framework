"use client";
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '../catalogue';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Alert, Box, Checkbox, FormControlLabel } from '@mui/material';
import { ConfirmationPolicy, reviewSectionItems } from '../application-workflow/src/sections';
import { APPLICATION_STEPS, type ReviewState } from '../application-workflow/src/workflow';
type Input = { variant:ApplicationVariant; state:Exclude<ReviewState<ApplicationInput>,{step:'registration'}>; pending:boolean; mutationError:boolean; confirmed:boolean; edit:(sectionId?:string)=>void; setConfirmed:(value:boolean)=>void; submit:()=>Promise<void>; setShowReceiptDetails:(value:boolean)=>void };
export function ConfirmationScreen({ input }: ScreenProps<Input,AppContext>) {
    const { variant,state,pending,mutationError,confirmed,edit,setConfirmed,submit,setShowReceiptDetails } = input;
    const complete = state.step === 'completion';
    const confirmConfig=useComponentPresentation('field.confirmed');
    return <WorkflowFrame step={complete ? 3 : 2} steps={APPLICATION_STEPS} title={complete ? 'Application Details' : 'Confirm Your Information'} subtitle={complete ? 'Submitted information for this session.' : 'Please review the details below before submitting your application.'}>
        <WorkflowColumns sections={reviewSectionItems({variant,data:state.snapshot,edit:complete?undefined:edit,pending})} aside={{id:'coverage',label:'Coverage',node:<ConfirmationPolicy variant={variant} data={state.snapshot} onEdit={complete ? undefined : () => edit('coverage')} disabled={pending}/>}}/>
        {complete ? <WorkflowActions><AppButton configId="action.backToCompletion" variant="outlined" onClick={() => setShowReceiptDetails(false)}>Back to completion</AppButton></WorkflowActions> : <>
            {mutationError && <Alert severity="error" sx={{ mt: 2 }}>Submission could not be confirmed. Check whether the application was saved before attempting to submit again.</Alert>}
            <WorkflowActions>
                <Box sx={{ flex: '1 1 300px', minWidth: 0, bgcolor: '#fff', borderRadius: 3, px: 1.5 }}><FormControlLabel control={<Checkbox checked={confirmed} disabled={pending} onChange={event => setConfirmed(event.target.checked)}/>} label={confirmConfig?.label??"I confirm that the information provided is accurate."}/></Box>
                <AppButton configId="action.back" type="button" variant="outlined" disabled={pending} onClick={() => edit()}>Back</AppButton>
                <AppButton configId="action.submit" type="button" disabled={!confirmed || pending} onClick={() => void submit()}>{pending ? 'Submitting…' : variant.submitLabel}</AppButton>
            </WorkflowActions>
        </>}
    </WorkflowFrame>;
}
export const confirmationDefinition = defineScreen({id:SCREEN_IDS.confirmation,Component:ConfirmationScreen});
