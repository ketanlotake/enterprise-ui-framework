"use client";
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { MenuItem, Stack, Typography, Box } from '@mui/material';
import { AppField, AppButton, useScreenConfiguration, useComponentPresentation, ConfiguredOrder } from '@company/design-system';
import { WorkflowSection } from '@company/screen-templates';
import { configuredDefaults, type FieldIssue } from '@framework/configuration';
import type { ApplicationInput, LifeDesign } from '@company/data-access';
export const lifeCoverageOptions = ['10m', '20m'] as const;
const labels: Readonly<Record<string, string>> = Object.freeze({"10m": "¥10 million", "20m": "¥20 million"});
export const lifeCoverageLabel = (value: string) => labels[value] ?? value;
export function LifeCoverage({ options = lifeCoverageOptions }: { options?: readonly string[] } = {}) {
    const { control } = useFormContext<ApplicationInput>();
    return <Stack spacing={2}><Controller name="coverage" control={control} render={({ field, fieldState }) => <AppField required select label="Coverage" {...field} error={!!fieldState.error} helperText={fieldState.error?.message}>{options.map(value => <MenuItem key={value} value={value}>{lifeCoverageLabel(value)}</MenuItem>)}</AppField>}/></Stack>;
}

export const lifeDesignDefaults: Readonly<LifeDesign> = Object.freeze({ referenceDate: '', course: '', currency: '', guaranteePeriod: '', rider: '', premiumMethod: '', accumulationRate: '', singlePremium: '', exchangeRate: '', crossRate: '', receiptCurrency: '', installments: '', desiredPayment: '' });
const courseOptions = [['regular','Regular payment course'],['optional','Optional receipt course'],['accumulation','Accumulation increase course']] as const;
const currencyOptions = [['USD','US dollar (USD)'],['AUD','Australian dollar (AUD)'],['JPY','Japanese yen (JPY)']] as const;
const guaranteeOptions = [['5','5 years — rate reset'],['10','10 years — rate reset'],['20','20 years — rate reset'],['lifetime','Lifetime — no rate reset']] as const;
const riderOptions = [['none','No rider — selected currency'],['yen','JPY premium payment rider'],['foreign','Foreign currency payment rider']] as const;
const methodOptions = [['direct','Enter premium directly'],['desired','Calculate from desired periodic payment']] as const;
const receiptOptions = [['JPY','Japanese yen'],['foreign','Foreign currency']] as const;
type DesignKey = keyof LifeDesign;
type Choice = readonly (readonly [string, string])[];
function DesignField({ name, label, options, required, disabled, type = 'text', hint }: { name: DesignKey; label: string; options?: Choice; required?: boolean; disabled?: boolean; type?: string; hint?: string }) {
    const { control } = useFormContext<ApplicationInput>();
    return <Controller name={`lifeDesign.${name}`} control={control} defaultValue="" render={({ field, fieldState }) =>
        <AppField {...field} value={field.value ?? ''} label={label} required={required} disabled={disabled} type={type}
            configurableVisibility={name==="crossRate"||name==="accumulationRate"} select={!!options} error={!!fieldState.error} helperText={fieldState.error?.message ?? hint}
            slotProps={type === 'date' ? { inputLabel: { shrink: true } } : undefined}>
            {options?.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
        </AppField>}/>;
}
function Group({ title, configId, children }: { configId:string;title: string; children: ReactNode }) {
    const config=useComponentPresentation(configId); return <WorkflowSection configId={configId} title={title} icon="shield"><Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",sm:config?.columns===2?"repeat(2,minmax(0,1fr))":"minmax(0,1fr)"},gap:1.5}}>{children}</Box></WorkflowSection>;
}
export function LifeProductDesign() {
    const { control, setValue } = useFormContext<ApplicationInput>();
    const {configuration,screenId}=useScreenConfiguration();
    const [course,currency,premiumMethod]=useWatch({control,name:['lifeDesign.course','lifeDesign.currency','lifeDesign.premiumMethod']});
    const regular=course==='regular';
    const foreign=!!currency&&currency!=='JPY';
    const desired=premiumMethod==='desired';
    return <Stack spacing={1.5}><ConfiguredOrder items={[{id:'section.productDesign',node:<Group configId="section.productDesign" title="Product Design">
            <DesignField name="referenceDate" label="Calculation reference date" type="date" required/>
            <DesignField name="course" label="Course" options={courseOptions} required/>
            <DesignField name="currency" label="Policy currency" options={currencyOptions} required/>
            <DesignField name="guaranteePeriod" label="Interest rate guarantee period" options={guaranteeOptions} required/>
            <Typography variant="caption" color="text.secondary">This is whole life insurance, not a product intended to be surrendered at the end of the guarantee period.</Typography>
            <DesignField name="rider" label="Premium payment rider" options={riderOptions} required/>
            <AppButton configId="action.resetDesign" configurableVisibility type="button" variant="outlined" onClick={() => setValue('lifeDesign', configuredDefaults({lifeDesign:{...lifeDesignDefaults}},configuration,screenId).lifeDesign, {shouldDirty:true,shouldValidate:true})}>Reset product design</AppButton>
        </Group>},{id:"section.premium",node:<Group configId="section.premium" title="Premium Settings">
            <DesignField name="premiumMethod" label="Premium input method" options={methodOptions} required/>
            <DesignField name="accumulationRate" label="Accumulation interest rate (%)" disabled hint="Insurer quote required; not calculated by this demo."/>
            <DesignField name="singlePremium" label={`Single-payment premium (${currency ?? 'policy currency'})`} required={!desired} disabled={desired}/>
            <Typography variant="caption" color="text.secondary">The reference screen indicates a higher rate for basic coverage of at least AUD 500,000 in the AUD example. Eligibility must be confirmed with the insurer.</Typography>
            <Typography variant="subtitle2" fontWeight={700}>Exchange rates</Typography>
            <DesignField name="exchangeRate" label="Foreign exchange rate (JPY per unit)" required={foreign} disabled={!foreign}/>
            <AppButton configId="action.ttm" configurableVisibility type="button" variant="outlined" disabled>Get insurer TTM rate</AppButton>
            <DesignField name="crossRate" label="Cross rate (1 USD in AUD)" disabled={currency !== 'AUD'}/>
            <AppButton configId="action.crossRate" configurableVisibility type="button" variant="outlined" disabled>Get cross rate</AppButton>
            <Typography variant="caption" color="text.secondary">Live rate retrieval requires an insurer integration. Enter available rates manually.</Typography>
        </Group>},{id:"section.payout",node:<Group configId="section.payout" title="Payout Settings">
            <DesignField name="receiptCurrency" label="Periodic payment receipt currency" options={receiptOptions} required={regular} disabled={!regular}/>
            <DesignField name="installments" label="Number of receipt installments" required={regular} disabled={!regular}/>
            <DesignField name="desiredPayment" label="Desired amount per payment" required={desired} disabled={!desired} hint="Enter in the selected receipt currency; confirm applicable units with insurer."/>
            <AppButton configId="action.calculatePremium" configurableVisibility type="button" variant="outlined" disabled>Calculate premium</AppButton>
            <Box><Typography variant="caption" color="text.secondary">Premium calculation is unavailable until the insurer calculation service is connected.</Typography></Box>
        </Group>}]}/></Stack>;
}
export function lifeDesignSummary(data: Readonly<ApplicationInput>): readonly (readonly [string, string, string?])[] {
    const d = data.lifeDesign;
    if (!d) return [];
    const label = (choices: Choice, value: string) => choices.find(([key]) => key === value)?.[1] ?? value;
    return [
        ['Calculation reference date', d.referenceDate,'lifeDesign.referenceDate'], ['Course', label(courseOptions,d.course),'lifeDesign.course'], ['Currency',label(currencyOptions,d.currency),'lifeDesign.currency'],
        ['Guarantee period',label(guaranteeOptions,d.guaranteePeriod),'lifeDesign.guaranteePeriod'], ['Premium rider',label(riderOptions,d.rider),'lifeDesign.rider'],
        ['Premium input method',label(methodOptions,d.premiumMethod),'lifeDesign.premiumMethod'],
        ['Accumulation interest rate', d.accumulationRate ? d.accumulationRate + '%' : 'Not provided','lifeDesign.accumulationRate'],
        ...(d.premiumMethod === 'direct' ? [['Single-payment premium', (d.singlePremium ?? '') + ' ' + d.currency,'lifeDesign.singlePremium'] as const] : []),
        ...(d.currency !== 'JPY' ? [['Foreign exchange rate', (d.exchangeRate ?? '') + ' JPY','lifeDesign.exchangeRate'] as const] : []),
        ...(d.currency === 'AUD' && d.crossRate ? [['Cross rate', '1 USD = ' + d.crossRate + ' AUD','lifeDesign.crossRate'] as const] : []),
        ...(d.course === 'regular' ? [['Receipt currency',label(receiptOptions,d.receiptCurrency ?? ''),'lifeDesign.receiptCurrency'], ['Receipt installments',d.installments ?? '','lifeDesign.installments']] as const : []),
        ...(d.premiumMethod === 'desired' ? [['Desired amount per payment', d.desiredPayment ?? '','lifeDesign.desiredPayment'] as const] : [])
    ];
}

/** Product-owned presence validation; the common workflow delegates to this hook. */
export function lifeApplicationIssues(data:Readonly<ApplicationInput>):readonly FieldIssue[]{
    return data.lifeDesign?[]:[{path:['lifeDesign','referenceDate'],message:'Complete product design'}];
}
