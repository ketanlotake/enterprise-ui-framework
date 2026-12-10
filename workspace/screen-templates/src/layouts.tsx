"use client";
import { useId, useState, type ComponentType, type ReactNode } from 'react';
import { Box, Stack, Tabs, Tab } from '@mui/material';
import { useScreenConfiguration, useComponentPresentation } from '@framework/design-system';
import { orderTemplateSections, type ResolvedTemplate } from '@framework/configuration';
import { useScreenTemplate } from './context';
export type TemplateSection={id:string;label:string;node:ReactNode};
export type LayoutProps={sections:readonly TemplateSection[];aside:ReactNode;config:ResolvedTemplate;revealAll?:boolean;initialSection?:string};
function Main({sections}:{sections:readonly TemplateSection[]}){
    return <Stack spacing={1.5} sx={{minWidth:0}}>{sections.map(s=><Box key={s.id} sx={{minWidth:0}}>{s.node}</Box>)}</Stack>;
}
function TwoColumn({sections,aside,config}:LayoutProps){
    const left=config.sidebarPosition==='left';
    const stack=!config.sidebarVisible||config.sidebarPosition==='top'||config.sidebarPosition==='bottom';
    const first=config.sidebarVisible&&(left||config.sidebarPosition==='top');
    return <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:stack?'minmax(0,1fr)':left?'minmax(0,1fr) minmax(0,2fr)':'minmax(0,2fr) minmax(0,1fr)'},gap:{xs:2,md:3},alignItems:'start'}}>
        {first&&<Box sx={{minWidth:0}}>{aside}</Box>}<Main sections={sections}/>{!first&&<Box sx={{minWidth:0}}>{aside}</Box>}
    </Box>;
}
function SingleColumn(props:LayoutProps){
    return <TwoColumn {...props} config={{...props.config,sidebarPosition:props.config.sidebarPosition==='left'||props.config.sidebarPosition==='top'?'top':'bottom'}}/>;
}
function Tabbed({sections,aside,config,revealAll,initialSection}:LayoutProps){
    const id=useId();
    const content=[...sections,{id:'coverage',label:'Coverage',node:aside}];
    const first=config.sidebarVisible&&(config.sidebarPosition==='left'||config.sidebarPosition==='top');
    if(first){const coverage=content.pop()!;content.unshift(coverage);}
    const [active,setActive]=useState(()=>content.some(s=>s.id===initialSection)?initialSection!:content[0]?.id??'coverage');
    // Inputs stay mounted across tabs. Validation reveals every panel, including coverage.
    return <Stack spacing={2}>
        {!revealAll&&<Tabs value={active} onChange={(_,value:string)=>setActive(value)} variant="scrollable" scrollButtons="auto" aria-label="Application sections">
            {content.map(s=><Tab key={s.id} value={s.id} label={s.label} id={id+'-tab-'+s.id} aria-controls={id+'-panel-'+s.id}/>)}
        </Tabs>}
        {content.map(s=><Box key={s.id} role={revealAll?undefined:'tabpanel'} id={id+'-panel-'+s.id} aria-labelledby={revealAll?undefined:id+'-tab-'+s.id} hidden={!revealAll&&active!==s.id} sx={{minWidth:0,'&[hidden]':{display:'none'}}}>{s.node}</Box>)}
    </Stack>;
}
const layouts:Readonly<Record<string,ComponentType<LayoutProps>>>=Object.freeze({
    'registration-two-column':TwoColumn,'registration-single-column':SingleColumn,'registration-tabbed':Tabbed,
    'confirmation-two-column':TwoColumn,'confirmation-single-column':SingleColumn,'confirmation-tabbed':Tabbed
});
export function WorkflowColumns({sections,main,aside,revealAll,initialSection}:{sections?:readonly TemplateSection[];main?:ReactNode;aside:ReactNode;revealAll?:boolean;initialSection?:string}){
    const template=useScreenTemplate(), {screenId,configuration}=useScreenConfiguration();
    const layout=useComponentPresentation('layout');
    const items=orderTemplateSections(sections??[{id:'content',label:'Information',node:main}],template.sectionOrder,id=>configuration[screenId+'.'+id]?.order)
        .map(s=>({...s,label:configuration[screenId+'.'+s.id]?.label??s.label}));
    const Layout=layouts[template.templateId]??TwoColumn;
    // Existing component-level one-column setting remains compatible with the default template.
    const config=layout?.columns===1&&Layout===TwoColumn?{...template,sidebarPosition:'bottom' as const}:template;
    return <Box data-template-id={template.templateId||'registration-two-column'}><Layout sections={items} aside={aside} config={config} revealAll={revealAll} initialSection={initialSection}/></Box>;
}
