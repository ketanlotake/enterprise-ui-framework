"use client";
import { useId, useState, type ReactNode } from 'react';
import { Box, Stack, Tabs, Tab } from '@mui/material';
import { type ResolvedTemplate } from '@framework/configuration';
import { SectionExpansionContext } from './context';
export type TemplateSection={id:string;label:string;node:ReactNode;labelConfigId?:string};
export type LayoutProps={sections:readonly TemplateSection[];aside:TemplateSection;config:ResolvedTemplate;deferInactiveSections?:boolean;revealAll?:boolean;initialSection?:string};
function Main({sections}:{sections:readonly TemplateSection[]}){
    return <Stack spacing={1.5} sx={{minWidth:0}}>{sections.map(s=><Box key={s.id} sx={{minWidth:0}}>{s.node}</Box>)}</Stack>;
}
export function TwoColumn({sections,aside,config}:LayoutProps){
    const left=config.sidebarPosition==='left';
    const stack=!config.sidebarVisible||config.sidebarPosition==='top'||config.sidebarPosition==='bottom';
    const first=config.sidebarVisible&&(left||config.sidebarPosition==='top');
    return <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:stack?'minmax(0,1fr)':left?'minmax(0,1fr) minmax(0,2fr)':'minmax(0,2fr) minmax(0,1fr)'},gap:{xs:2,md:3},alignItems:'start'}}>
        {first&&<Box sx={{minWidth:0}}>{aside.node}</Box>}<Main sections={sections}/>{!first&&<Box sx={{minWidth:0}}>{aside.node}</Box>}
    </Box>;
}
export function SingleColumn(props:LayoutProps){
    return <TwoColumn {...props} config={{...props.config,sidebarPosition:props.config.sidebarPosition==='left'||props.config.sidebarPosition==='top'?'top':'bottom'}}/>;
}
export function Tabbed({sections,aside,config,revealAll,initialSection,deferInactiveSections=false}:LayoutProps){
    const id=useId();
    const content=[...sections,aside];
    const first=config.sidebarVisible&&(config.sidebarPosition==='left'||config.sidebarPosition==='top');
    if(first){const firstSection=content.pop()!;content.unshift(firstSection);}
    const [active,setActive]=useState(()=>content.some(s=>s.id===initialSection)?initialSection!:content[0]?.id??aside.id);
    // The registered template may defer unvisited bodies; visited bodies stay mounted.
    // Defaults and schema live in the parent form, so unopened fields still validate.
    const [visited,setVisited]=useState<ReadonlySet<string>>(()=>new Set([active]));
    
    function select(value:string){setActive(value);setVisited(old=>old.has(value)?old:new Set([...old,value]));}
    // Validation reveals every panel.
    return <SectionExpansionContext.Provider value={true}><Stack spacing={2}>
        {!revealAll&&<Tabs value={active} onChange={(_,value:string)=>select(value)} variant="scrollable" scrollButtons="auto" aria-label="Application sections">
            {content.map(s=><Tab key={s.id} value={s.id} label={s.label} id={id+'-tab-'+s.id} aria-controls={id+'-panel-'+s.id}/>)}
        </Tabs>}
        {content.map(s=><Box key={s.id} role={revealAll?undefined:'tabpanel'} id={id+'-panel-'+s.id} aria-labelledby={revealAll?undefined:id+'-tab-'+s.id} hidden={!revealAll&&active!==s.id} sx={{minWidth:0,'&[hidden]':{display:'none'}}}>{!deferInactiveSections||revealAll||active===s.id||visited.has(s.id)?s.node:null}</Box>)}
    </Stack></SectionExpansionContext.Provider>;
}
