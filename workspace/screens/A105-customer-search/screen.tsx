"use client";
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { defineScreen, ScreenRuntime, type ScreenProps } from '@company/screen-engine';
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { CustomersScreen, customerListOptions } from '@company/customer';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
type Input = {queryClient:QueryClient};
function CustomerSearchContent({context}:ScreenProps<Input,AppContext>) {
    return <CustomersScreen ctx={context.workspace}/>;
}
export const customerSearchDefinition=defineScreen({
    id:SCREEN_IDS.customers,Component:CustomerSearchContent,
    START:async ({input,workspace})=>{await input.queryClient.fetchQuery(customerListOptions(workspace));}
});
export function CustomerSearchScreen({ctx,configuration}:{ctx:AppContext;configuration:PageConfiguration}) {
    const queryClient=useQueryClient();
    return <ComponentConfigurationProvider screenId={SCREEN_IDS.customers} configuration={configuration.components}><ScreenTemplateProvider configuration={configuration.template}><ScreenRuntime definition={customerSearchDefinition} workspace={ctx} input={{queryClient}}/></ScreenTemplateProvider></ComponentConfigurationProvider>;
}
