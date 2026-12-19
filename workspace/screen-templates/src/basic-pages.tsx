"use client";
import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { useScreenTemplate } from './context';
import { StandardPage } from './pages';

/** Workspace-owned reusable screen patterns; no business data, permissions or mutations. */
export const basicTemplateIds=Object.freeze({
    details:'details-standard',
    'master-detail':'master-detail',
    selection:'selection-grid',
    documents:'documents-standard',
    decision:'decision-review',
    'work-queue':'work-queue',
    comparison:'comparison-table',
    history:'history-timeline',
    report:'report-standard',
    administration:'administration-split'
} as const);

export type ComparisonColumn={id:string;label:ReactNode};
export type ComparisonRow={id:string;label:ReactNode;cells:Readonly<Record<string,ReactNode>>};
export type HistoryEntry={id:string;title:ReactNode;time?:ReactNode;description?:ReactNode};
type Common={title:string;actions?:ReactNode};
export type BasicTemplateProps=Common & (
    | {kind:'details';children:ReactNode;summary?:ReactNode}
    | {kind:'master-detail';list:ReactNode;detail:ReactNode}
    | {kind:'selection';items:readonly {id:string;node:ReactNode}[];empty?:ReactNode;filters?:ReactNode}
    | {kind:'documents';documents:ReactNode;upload?:ReactNode}
    | {kind:'decision';review:ReactNode;decision:ReactNode}
    | {kind:'work-queue';filters:ReactNode;results:ReactNode;bulkActions?:ReactNode}
    | {kind:'comparison';columns:readonly ComparisonColumn[];rows:readonly ComparisonRow[];filters?:ReactNode;empty?:ReactNode}
    | {kind:'history';entries:readonly HistoryEntry[];filters?:ReactNode;empty?:ReactNode}
    | {kind:'report';content:ReactNode;filters?:ReactNode;metrics?:readonly {id:string;node:ReactNode}[]}
    | {kind:'administration';settings:ReactNode;navigation?:ReactNode}
);

function Panel({children,scroll=false}:{children:ReactNode;scroll?:boolean}){
    const {density}=useScreenTemplate();
    return <Paper variant="outlined" sx={{minWidth:0,p:density==='compact'?1.5:2,overflowX:scroll?'auto':undefined}}>{children}</Paper>;
}

/** Layout changes can reorder/stack slots, but never remove supplied content. */
function SplitPanels({primary,secondary,equal=false}:{primary:ReactNode;secondary:ReactNode;equal?:boolean}){
    const config=useScreenTemplate();
    const sideBySide=config.sidebarVisible&&(config.sidebarPosition==='left'||config.sidebarPosition==='right');
    const secondaryFirst=config.sidebarVisible&&(config.sidebarPosition==='left'||config.sidebarPosition==='top');
    const columns=equal?'minmax(0,1fr) minmax(0,1fr)':secondaryFirst?'minmax(0,1fr) minmax(0,2fr)':'minmax(0,2fr) minmax(0,1fr)';
    return <Box sx={{display:'grid',gap:2,minWidth:0,alignItems:'start',
        gridTemplateColumns:{xs:'minmax(0,1fr)',md:sideBySide?columns:'minmax(0,1fr)'}}}>
        {secondaryFirst?<><Box key="secondary" sx={{minWidth:0}}>{secondary}</Box><Box key="primary" sx={{minWidth:0}}>{primary}</Box></>:<><Box key="primary" sx={{minWidth:0}}>{primary}</Box><Box key="secondary" sx={{minWidth:0}}>{secondary}</Box></>}
    </Box>;
}

/** Render slots supplied by the numbered screen. That screen owns selection, validation, queries and actions. */
export function BasicPage(props:BasicTemplateProps){
    let body:ReactNode;
    switch(props.kind){
        case 'details':
            body=props.summary==null?<Panel>{props.children}</Panel>:
                <SplitPanels primary={<Panel>{props.children}</Panel>} secondary={<Panel>{props.summary}</Panel>}/>;
            break;
        case 'master-detail':
            body=<SplitPanels equal primary={<Panel>{props.list}</Panel>} secondary={<Panel>{props.detail}</Panel>}/>;
            break;
        case 'selection':
            body=<Stack spacing={2}>
                {props.filters!=null&&<Panel>{props.filters}</Panel>}
                {props.items.length===0?<Panel>{props.empty??<p>No items available.</p>}</Panel>:
                    <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',sm:'repeat(2,minmax(0,1fr))',md:'repeat(3,minmax(0,1fr))'}}}>
                        {props.items.map(item=><Panel key={item.id}>{item.node}</Panel>)}
                    </Box>}
            </Stack>;
            break;
        case 'documents':
            body=props.upload==null?<Panel scroll>{props.documents}</Panel>:
                <SplitPanels primary={<Panel scroll>{props.documents}</Panel>} secondary={<Panel>{props.upload}</Panel>}/>;
            break;
        case 'decision':
            body=<SplitPanels primary={<Panel>{props.review}</Panel>} secondary={<Panel>{props.decision}</Panel>}/>;
            break;
        case 'work-queue':
            body=<Stack spacing={2}><Panel>{props.filters}</Panel>
                {props.bulkActions!=null&&<Panel>{props.bulkActions}</Panel>}
                <Panel scroll>{props.results}</Panel>
            </Stack>;
            break;
        case 'comparison':
            body=<Stack spacing={2}>
                {props.filters!=null&&<Panel>{props.filters}</Panel>}
                <Panel scroll>{props.columns.length===0||props.rows.length===0?(props.empty??<p>No comparison data available.</p>):
                    <Box component="table" aria-label={props.title} sx={{width:'100%',borderCollapse:'collapse','& th, & td':{p:1.5,borderBottom:'1px solid',borderColor:'divider',textAlign:'start',verticalAlign:'top',minWidth:120}}}>
                        <thead><tr><th scope="col">Attribute</th>{props.columns.map(column=><th key={column.id} scope="col">{column.label}</th>)}</tr></thead>
                        <tbody>{props.rows.map(row=><tr key={row.id}><th scope="row">{row.label}</th>{props.columns.map(column=><td key={column.id}>{row.cells[column.id]??'—'}</td>)}</tr>)}</tbody>
                    </Box>}</Panel>
            </Stack>;
            break;
        case 'history':
            body=<Stack spacing={2}>
                {props.filters!=null&&<Panel>{props.filters}</Panel>}
                <Panel>{props.entries.length===0?(props.empty??<p>No history available.</p>):
                    <Stack component="ol" spacing={2} sx={{m:0,pl:3}}>
                        {props.entries.map(entry=><Box component="li" key={entry.id} sx={{pl:1,borderLeft:'2px solid',borderColor:'divider'}}>
                            <Typography component="h2" variant="subtitle1">{entry.title}</Typography>
                            {entry.time!=null&&<Typography component="div" variant="caption" color="text.secondary">{entry.time}</Typography>}
                            {entry.description!=null&&<Box>{entry.description}</Box>}
                        </Box>)}
                    </Stack>}</Panel>
            </Stack>;
            break;
        case 'report':
            body=<Stack spacing={2}>
                {props.filters!=null&&<Panel>{props.filters}</Panel>}
                {!!props.metrics?.length&&<Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',sm:'repeat(2,minmax(0,1fr))',md:'repeat(3,minmax(0,1fr))'}}}>
                    {props.metrics.map(metric=><Panel key={metric.id}>{metric.node}</Panel>)}
                </Box>}
                <Panel scroll>{props.content}</Panel>
            </Stack>;
            break;
        case 'administration':
            body=props.navigation==null?<Panel>{props.settings}</Panel>:
                <SplitPanels primary={<Panel>{props.settings}</Panel>} secondary={<Panel>{props.navigation}</Panel>}/>;
            break;
    }
    return <StandardPage title={props.title} actions={props.actions}>{body}</StandardPage>;
}
