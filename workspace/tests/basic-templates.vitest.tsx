import { test, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BasicScreenTemplate, basicTemplateIds, ScreenTemplateProvider, type BasicTemplateProps } from '@workspace/screen-templates';
import { resolveTemplateConfiguration, templateDefaults } from '@framework/configuration';

const examples:readonly {props:BasicTemplateProps;slots:readonly string[]}[]=[
    {props:{kind:'details',title:'Details',children:<p>Information slot</p>,summary:<p>Summary slot</p>},slots:['Information slot','Summary slot']},
    {props:{kind:'master-detail',title:'Master detail',list:<p>List slot</p>,detail:<p>Detail slot</p>},slots:['List slot','Detail slot']},
    {props:{kind:'selection',title:'Selection',filters:<p>Filter slot</p>,items:[{id:'one',node:<p>First choice</p>},{id:'two',node:<p>Second choice</p>}]},slots:['Filter slot','First choice','Second choice']},
    {props:{kind:'documents',title:'Documents',documents:<p>Document list slot</p>,upload:<p>Upload slot</p>},slots:['Document list slot','Upload slot']},
    {props:{kind:'decision',title:'Decision',review:<p>Review slot</p>,decision:<p>Decision slot</p>},slots:['Review slot','Decision slot']},
    {props:{kind:'work-queue',title:'Work queue',filters:<p>Queue filters</p>,results:<p>Queue results</p>,bulkActions:<p>Bulk slot</p>},slots:['Queue filters','Queue results','Bulk slot']}
];

for(const {props,slots} of examples){
    test(props.kind+' renders all supplied slots exactly once and scoped layout never drops content',()=>{
        const configuration={...templateDefaults,templateId:basicTemplateIds[props.kind]};
        const view=render(<ScreenTemplateProvider configuration={configuration}><BasicScreenTemplate {...props}/></ScreenTemplateProvider>);
        expect(screen.getByRole('heading',{name:props.title})).toBeVisible();
        for(const slot of slots)expect(screen.getAllByText(slot)).toHaveLength(1);
        view.rerender(<ScreenTemplateProvider configuration={{...configuration,sidebarVisible:false,density:'compact'}}><BasicScreenTemplate {...props}/></ScreenTemplateProvider>);
        for(const slot of slots)expect(screen.getAllByText(slot)).toHaveLength(1);
    });
}

test('master-detail slots retain local input on scoped reorder',()=>{
    const config={...templateDefaults,templateId:basicTemplateIds['master-detail']};
    const props={kind:'master-detail',title:'Records',list:<input aria-label="List filter" defaultValue=""/>,detail:<p>Details</p>} as const;
    const view=render(<ScreenTemplateProvider configuration={config}><BasicScreenTemplate {...props}/></ScreenTemplateProvider>);
    fireEvent.change(screen.getByLabelText('List filter'),{target:{value:'Retained'}});
    view.rerender(<ScreenTemplateProvider configuration={{...config,sidebarPosition:'left'}}><BasicScreenTemplate {...props}/></ScreenTemplateProvider>);
    expect(screen.getByLabelText('List filter')).toHaveValue('Retained');
});

test('selection handles empty content and a caller-owned action',()=>{
    const choose=vi.fn();
    const view=render(<BasicScreenTemplate kind="selection" title="Choose" items={[]} empty={<p>No choices match</p>}/>);
    expect(screen.getByText('No choices match')).toBeVisible();
    view.rerender(<BasicScreenTemplate kind="selection" title="Choose" items={[{id:'a',node:<button onClick={choose}>Choose A</button>}]}/>);
    expect(screen.queryByText('No choices match')).not.toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Choose A'}));
    expect(choose).toHaveBeenCalledTimes(1);
});

test('decision and header actions belong to the caller and do not run on render',()=>{
    const approve=vi.fn(),back=vi.fn();
    render(<BasicScreenTemplate kind="decision" title="Review" actions={<button onClick={back}>Back</button>}
        review={<p>Review details</p>} decision={<button onClick={approve}>Approve</button>}/>);
    expect(approve).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Approve'}));
    fireEvent.click(screen.getByRole('button',{name:'Back'}));
    expect(approve).toHaveBeenCalledTimes(1);
    expect(back).toHaveBeenCalledTimes(1);
});

test('scoped configuration supports reusable IDs without a placeholder screen',()=>{
    const scope={tenantId:'child',productId:'example'};
    const configuration=resolveTemplateConfiguration([
        {tenantId:'parent',screens:{example:{density:'compact',sidebarPosition:'left'}}},
        {tenantId:'child',productId:'example',screens:{example:{sidebarVisible:false}}}
    ],scope,['parent','child'],'example',basicTemplateIds.details,[basicTemplateIds.details]);
    expect(configuration).toMatchObject({templateId:'details-standard',density:'compact',sidebarPosition:'left',sidebarVisible:false});
    render(<ScreenTemplateProvider configuration={configuration}><BasicScreenTemplate kind="details" title="Scoped details" summary={<p>Summary</p>}><p>Content</p></BasicScreenTemplate></ScreenTemplateProvider>);
    expect(screen.getByText('Summary')).toBeVisible();
    expect(screen.getByText('Content')).toBeVisible();
});

test('incompatible template ID cannot silently omit required slots',()=>{
    const config={...templateDefaults,templateId:basicTemplateIds.details};
    expect(()=>render(<ScreenTemplateProvider configuration={config}><BasicScreenTemplate kind="decision" title="Decision" review={<p>Review</p>} decision={<p>Decision</p>}/></ScreenTemplateProvider>)).toThrow('Incompatible basic screen template');
});
