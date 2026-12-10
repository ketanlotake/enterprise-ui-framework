"use client";
import { CustomersScreen } from '@company/customer';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import { resolvePresentation, type AppContext } from '@company/platform-context';
export function CustomerSearchScreen({ctx}:{ctx:AppContext}) { return <ComponentConfigurationProvider screenId={SCREEN_IDS.customers} configuration={resolvePresentation(ctx.tenantId,ctx.productId)}><section data-screen-id={SCREEN_IDS.customers}><CustomersScreen ctx={ctx}/></section></ComponentConfigurationProvider>; }
