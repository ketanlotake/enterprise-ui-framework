"use client";
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { CustomersScreen } from '@company/customer';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { resolvePresentation, resolveScreenTemplate, type AppContext } from '@company/platform-context';
export function CustomerSearchScreen({ctx}:{ctx:AppContext}) { return <ComponentConfigurationProvider screenId={SCREEN_IDS.customers} configuration={resolvePresentation(ctx.tenantId,ctx.productId)}><ScreenTemplateProvider configuration={resolveScreenTemplate(ctx.tenantId,ctx.productId,SCREEN_IDS.customers)}><section data-screen-id={SCREEN_IDS.customers}><CustomersScreen ctx={ctx}/></section></ScreenTemplateProvider></ComponentConfigurationProvider>; }
