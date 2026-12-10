import { PageTemplate, FormSection } from '@company/screen-templates';
import { SCREEN_IDS } from '../catalogue';
import type { AppContext } from '@company/platform-context';
export function DashboardScreen({ctx,count}:{ctx:AppContext;count:number}) {
    return <section data-screen-id={SCREEN_IDS.dashboard}><PageTemplate title="Dashboard"><FormSection title="Current workspace"><p>Tenant: {ctx.tenantId} · Product: {ctx.productId}</p><p>Customer count: {count}</p><p>Permissions: {ctx.permissions.join(', ')}</p></FormSection></PageTemplate></section>;
}
