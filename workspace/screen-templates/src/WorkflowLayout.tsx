"use client";
import { useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import { Box, Button, Paper, Stack, Typography, alpha } from '@mui/material';

import { useComponentPresentation, useScreenConfiguration, AppButton } from '@framework/design-system';
import { useScreenTemplate, SectionExpansionContext } from './context';

// Static, translucent-looking surfaces: no live blur, animation or image assets.
const surface = { borderRadius: 4, borderColor: '#e5e9f0', bgcolor: '#fff', boxShadow: '0 2px 8px rgba(30,45,70,.035)' };
export type WorkflowStep = number;
export type SectionIcon = 'person' | 'people' | 'agent' | 'payment' | 'shield';
const paths: Record<SectionIcon, ReactNode> = {
    person: <><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/></>,
    people: <><circle cx="9" cy="8" r="3.5"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M16 5a4 4 0 0 1 0 8M18 15a5 5 0 0 1 4 5v1"/></>,
    agent: <><path d="M4 14v-3a8 8 0 0 1 16 0v3M4 13H3v5h4v-5H4M20 13h1v5h-4v-5h3M20 18a3 3 0 0 1-3 3h-4"/></>,
    payment: <><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 9h18M6 15h4"/></>,
    shield: <><path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6l9-4Z"/><path d="m8 12 3 3 5-6"/></>,
};
export function WorkflowIcon({ icon }: { icon: SectionIcon }) {
    return <Box component="span" aria-hidden="true" sx={theme => ({ width: 44, height: 40, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2.5, bgcolor: alpha(theme.palette.primary.main, .08), color: 'primary.main' })}>
        <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[icon]}</svg>
    </Box>;
}
export function BaseWorkflowFrame({ step, steps, title, subtitle, children }: { step: WorkflowStep; steps:readonly string[]; title: string; subtitle: string; children: ReactNode }) {
    const config=useComponentPresentation('screen');
    const template=useScreenTemplate();
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => { heading.current?.focus(); }, [step]);
    return <Box data-screen-template={template.templateId} sx={{ maxWidth: template.maxWidth, mx: 'auto', minWidth: 0 }}>
        <Typography ref={heading} tabIndex={-1} component="h1" sx={{ textAlign:template.headerAlign==='center'?'center':'start', fontSize: { xs: 28, sm: 36 }, fontWeight: 750, letterSpacing: '-.035em', lineHeight: 1.2, outline: 'none' }}>{config?.label??title}</Typography>
        {template.showSubtitle&&<Typography color="text.secondary" sx={{ textAlign:template.headerAlign==='center'?'center':'start', mt: .75, fontSize: { xs: 14, sm: 16 } }}>{config?.description??subtitle}</Typography>}
        {template.showProgress&&<Box component="ol" aria-label="Application progress" sx={{ listStyle: 'none', px: 0, py: { xs: 2, sm: 3 }, m: 0, mb: 1.5, display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
            {steps.map((label, index) => <Box component="li" key={label} aria-current={step === index + 1 ? 'step' : undefined} sx={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: { xs: .75, sm: 1.25 }, flex: index < steps.length-1 ? 1 : '0 1 auto' }}>
                <Box component="span" aria-hidden="true" sx={{ display: 'grid', placeItems: 'center', width: 32, height: 32, flexShrink: 0, borderRadius: '50%', bgcolor: step >= index + 1 ? 'primary.main' : '#e9edf4', color: step >= index + 1 ? 'primary.contrastText' : 'text.secondary', fontWeight: 600 }}>{step > index + 1 ? '✓' : index + 1}</Box>
                <Typography component="span" sx={{ color: step === index + 1 ? 'primary.main' : 'text.secondary', fontWeight: step === index + 1 ? 650 : 400, fontSize: { xs: 11, sm: 14 }, overflowWrap: 'anywhere' }}>{label}</Typography>
                {index < steps.length-1 && <Box aria-hidden="true" sx={{ height: '1px', flex: 1, minWidth: 4, bgcolor: step > index + 1 ? 'primary.main' : '#dce3ef' }}/>}
            </Box>)}
        </Box>}
        {children}
    </Box>;
}
export function WorkflowSection({ title:baseTitle, configId, icon, children, open, onToggle, onEdit, disabled }: { configId?:string; title: string; icon: SectionIcon; children: ReactNode; open?: boolean; onToggle?: () => void; onEdit?: () => void; disabled?: boolean }) {
    const config=useComponentPresentation(configId);
    const title=config?.label??baseTitle;
    const template=useScreenTemplate();
    const id = useId();
    const toggle=useContext(SectionExpansionContext)?undefined:onToggle;
    return <Paper component="section" variant="outlined" sx={surface} aria-labelledby={`${id}-title`}>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 2, py: template.density==='compact' ? .75 : 1.25 }}>
            {toggle ? <Button type="button" disabled={disabled} aria-expanded={open} aria-controls={`${id}-content`} onClick={toggle} sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', textAlign: 'left', color: 'text.primary', gap: 1.5, p: 0, minHeight: 44 }}>
                <WorkflowIcon icon={icon}/><Typography component="span" id={`${id}-title`} sx={{ flex: 1, fontWeight: 650, fontSize: { xs: 15, sm: 17 } }}>{title}</Typography>
                <Box component="span" aria-hidden="true" sx={{ fontSize: 19, lineHeight: 1 }}>{open ? '⌃' : '⌄'}</Box>
            </Button> : <><WorkflowIcon icon={icon}/><Typography component="h2" id={`${id}-title`} sx={{ flex: 1, minWidth: 0, fontWeight: 650, fontSize: { xs: 15, sm: 17 } }}>{title}</Typography>{onEdit && <AppButton configId={configId?configId+".edit":undefined} variant="text" type="button" aria-label={`Edit ${title}`} disabled={disabled} onClick={onEdit} sx={{ minHeight: 44 }}>Edit</AppButton>}</>}
        </Stack>
        {/* Keep collapsed inputs mounted so validation and values remain registered. */}
        <Box id={`${id}-content`} hidden={Boolean(toggle && !open)} sx={{ px: 2.5, pb: template.density==='compact'?1.25:2.25, '&[hidden]': { display: 'none' } }}>{children}</Box>
    </Paper>;
}
export function PolicyCard({ title:baseTitle, subtitle:baseSubtitle, value, valueLabel, children }: { title: string; subtitle: string; value: string; valueLabel: string; children?: ReactNode }) {
    const config=useComponentPresentation('card.policy');
    const title=config?.label??baseTitle, subtitle=config?.description??baseSubtitle;
    return <Paper component="section" aria-label="Product design" variant="outlined" sx={theme => ({ ...surface, overflow: 'hidden', borderColor: alpha(theme.palette.primary.main, .18), bgcolor: alpha(theme.palette.primary.main, .065) })}>
        <Stack spacing={2} sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1} alignItems="center"><Box sx={{ flex: 1, minWidth: 0 }}><Typography component="h2" sx={{ fontSize: { xs: 20, sm: 23 }, fontWeight: 750, letterSpacing: '-.035em', overflowWrap: 'anywhere' }}>{title}</Typography><Typography color="text.secondary" variant="body2">{subtitle}</Typography></Box><WorkflowIcon icon="shield"/></Stack>
            <Box sx={{ borderRadius: 3, p: 2, bgcolor: 'rgba(255,255,255,.68)' }}><Typography color="text.secondary" variant="body2">{valueLabel}</Typography><Typography component="p" sx={{ fontSize: { xs: 27, sm: 32 }, fontWeight: 750, letterSpacing: '-.04em', lineHeight: 1.15, overflowWrap: 'anywhere', fontVariantNumeric: 'tabular-nums', mt: .5 }}>{value}</Typography></Box>
        </Stack>
        {children && <Box sx={{ bgcolor: 'rgba(255,255,255,.86)', borderRadius: '16px 16px 0 0', p: 2.5 }}>{children}</Box>}
    </Paper>;
}
export function SummaryRows({ rows }: { rows: readonly (readonly [string, string, string?])[] }) {
    const {screenId,configuration}=useScreenConfiguration();
    const resolved=rows.map((row,index)=>({row,index,config:row[2]?configuration[screenId+'.row.'+row[2]]:undefined})).sort((a,b)=>(a.config?.order??a.index*10)-(b.config?.order??b.index*10)||a.index-b.index);
    return <Box component="dl" sx={{ m: 0 }}>{resolved.map(({row:[label,value,id],config}, i) => <Box key={id??label} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.6fr)', gap: 1.5, py: 1, borderBottom: i < rows.length - 1 ? '1px solid #e8ecf2' : 'none' }}><Typography component="dt" color="text.secondary" variant="body2">{config?.label??label}</Typography><Typography component="dd" sx={{ m: 0, fontWeight: 500, fontSize: 14, overflowWrap: 'anywhere' }}>{value}</Typography></Box>)}</Box>;
}
export function BaseWorkflowActions({ children }: { children: ReactNode }) {
    const template=useScreenTemplate();
    return <Box sx={{ position:template.stickyActions?'sticky':'static', bottom:0, zIndex:template.stickyActions?2:undefined, bgcolor:template.stickyActions?'background.default':undefined, pb:template.stickyActions?1:0, mt: 3, pt: 2, borderTop: '1px solid #e3e8ef', display: 'flex', flexWrap: 'wrap', justifyContent: template.actionAlign==='start'?'flex-start':template.actionAlign==='center'?'center':'flex-end', alignItems: 'center', gap: 1.5, '& .MuiButton-root': { minHeight: 46, borderRadius: 3, px: 3 } }}>{children}</Box>;
}
