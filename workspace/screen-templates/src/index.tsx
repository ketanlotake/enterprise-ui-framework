"use client";
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useComponentPresentation } from '@framework/design-system';
import { useScreenTemplate } from './context';
export { FormSection, LoadingState, ErrorState } from '@framework/screen-templates';
export { ScreenTemplateProvider, useScreenTemplate } from './context';
export { WorkflowColumns, type TemplateSection } from './layouts';
export { WorkflowFrame, WorkflowSection, PolicyCard, SummaryRows, WorkflowActions } from './WorkflowLayout';
export type { WorkflowStep, SectionIcon } from './WorkflowLayout';
type PageProps={title:string;actions?:ReactNode;children:ReactNode};
function PageBody({title,actions,children,compact=false}:PageProps & {compact?:boolean}){
    const config=useComponentPresentation('screen'), template=useScreenTemplate();
    return <Stack data-screen-template={template.templateId} spacing={compact||template.density==='compact'?1.5:3} sx={{maxWidth:template.maxWidth,mx:'auto',minWidth:0}}>
        <Stack direction="row" justifyContent={template.headerAlign==='center'?'center':'space-between'} alignItems="center"><Typography variant="h4" component="h1">{config?.label??title}</Typography>{actions}</Stack>{children}
    </Stack>;
}
function StandardPage(props:PageProps){return <PageBody {...props}/>;}
function CompactPage(props:PageProps){return <PageBody {...props} compact/>;}
export function PageTemplate(props:PageProps){
    const template=useScreenTemplate();
    const Page=template.templateId==='dashboard-compact'?CompactPage:StandardPage;
    return <Page {...props}/>;
}
type SearchProps={title:string;filters:ReactNode;children:ReactNode};
function StackedSearch({title,filters,children}:SearchProps){
    return <PageTemplate title={title}><Paper sx={{p:2}}>{filters}</Paper><Paper sx={{overflowX:'auto'}}>{children}</Paper></PageTemplate>;
}
function SideFilterSearch({title,filters,children}:SearchProps){
    const template=useScreenTemplate();
    const right=template.sidebarVisible&&template.sidebarPosition==='right';
    const columns=template.sidebarVisible&&['left','right'].includes(template.sidebarPosition);
    return <PageTemplate title={title}><Box sx={{display:'grid',gap:2,alignItems:'start',gridTemplateColumns:{xs:'minmax(0,1fr)',md:columns?(right?'minmax(0,3fr) minmax(0,1fr)':'minmax(0,1fr) minmax(0,3fr)'):'minmax(0,1fr)'}}}>
        {!(right||template.sidebarPosition==='bottom')&&<Paper sx={{p:2}}>{filters}</Paper>}<Paper sx={{overflowX:'auto'}}>{children}</Paper>{(right||template.sidebarPosition==='bottom')&&<Paper sx={{p:2}}>{filters}</Paper>}
    </Box></PageTemplate>;
}
export function SearchListTemplate(props:SearchProps){
    const template=useScreenTemplate();
    const Search=template.templateId==='search-side-filter'?SideFilterSearch:StackedSearch;
    return <Search {...props}/>;
}
export function CompletionBody({children}:{children:ReactNode}){
    const template=useScreenTemplate();
    return <Stack alignItems={template.templateId==='completion-wide'?'stretch':'center'} spacing={template.density==='compact'?2:3} sx={{maxWidth:template.templateId==='completion-wide'?template.maxWidth:660,mx:'auto',textAlign:'center',py:{xs:4,sm:6}}}>{children}</Stack>;
}
