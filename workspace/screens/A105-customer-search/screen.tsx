"use client";
import { ScreenTemplateProvider } from '@workspace/screen-templates';
import { CustomersScreen } from '@company/customer';
import { SCREEN_IDS } from '../catalogue';
import { ComponentConfigurationProvider } from '@framework/design-system';
import type { AppContext } from '@workspace/scope';
import type { PageConfiguration } from '@workspace/configuration-types';
export function CustomerSearchScreen({ctx,configuration}:{ctx:AppContext;configuration:PageConfiguration}) { return <ComponentConfigurationProvider screenId={SCREEN_IDS.customers} configuration={configuration.components}><ScreenTemplateProvider configuration={configuration.template}><section data-screen-id={SCREEN_IDS.customers}><CustomersScreen ctx={ctx}/></section></ScreenTemplateProvider></ComponentConfigurationProvider>; }
