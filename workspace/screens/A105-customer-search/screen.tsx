"use client";
import { CustomersScreen } from '@company/customer';
import { SCREEN_IDS } from '../catalogue';
import type { AppContext } from '@company/platform-context';
export function CustomerSearchScreen({ctx}:{ctx:AppContext}) { return <section data-screen-id={SCREEN_IDS.customers}><CustomersScreen ctx={ctx}/></section>; }
