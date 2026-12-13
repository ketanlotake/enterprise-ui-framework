"use client";
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useComponentPresentation } from '@framework/design-system';
import { useScreenTemplate } from './context';
export type PageProps={title:string;actions?:ReactNode;children:ReactNode};
function PageBody({title,actions,children,compact=false}:PageProps & {compact?:boolean}){
    const config=useComponentPresentation('screen'), template=useScreenTemplate();
    return <Stack data-screen-template={template.templateId} spacing={compact||template.density==='compact'?1.5:3} sx={{maxWidth:template.maxWidth,mx:'auto',minWidth:0}}>
        <Stack direction="row" flexWrap="wrap" gap={1} justifyContent={template.headerAlign==='center'?'center':'space-between'} alignItems="center"><Typography variant="h4" component="h1">{config?.label??title}</Typography>{actions}</Stack>{children}
    </Stack>;
}
export function StandardPage(props:PageProps){return <PageBody {...props}/>;}
export function CompactPage(props:PageProps){return <PageBody {...props} compact/>;}
export type SearchProps={title:string;filters:ReactNode;children:ReactNode};
export function StackedSearch({title,filters,children}:SearchProps){
    return <PageBody title={title}><Paper sx={{p:2}}>{filters}</Paper><Paper sx={{overflowX:'auto'}}>{children}</Paper></PageBody>;
}
export function SideFilterSearch({title,filters,children}:SearchProps){
    const template=useScreenTemplate();
    const right=template.sidebarVisible&&template.sidebarPosition==='right';
    const columns=template.sidebarVisible&&['left','right'].includes(template.sidebarPosition);
    return <PageBody title={title}><Box sx={{display:'grid',gap:2,alignItems:'start',gridTemplateColumns:{xs:'minmax(0,1fr)',md:columns?(right?'minmax(0,3fr) minmax(0,1fr)':'minmax(0,1fr) minmax(0,3fr)'):'minmax(0,1fr)'}}}>
        {!(right||template.sidebarPosition==='bottom')&&<Paper sx={{p:2}}>{filters}</Paper>}<Paper sx={{overflowX:'auto'}}>{children}</Paper>{(right||template.sidebarPosition==='bottom')&&<Paper sx={{p:2}}>{filters}</Paper>}
    </Box></PageBody>;
}
export type CompletionProps={children:ReactNode};
function CompletionLayout({children,wide=false}:CompletionProps & {wide?:boolean}){
    const template=useScreenTemplate();
    return <Stack alignItems="center" spacing={template.density==='compact'?2:3} sx={{maxWidth:wide?template.maxWidth:Math.min(660,template.maxWidth),mx:'auto',textAlign:'center',py:{xs:4,sm:6}}}>{children}</Stack>;
}
export function CenteredCompletion(props:CompletionProps){return <CompletionLayout {...props}/>;}
export function WideCompletion(props:CompletionProps){return <CompletionLayout {...props} wide/>;}
