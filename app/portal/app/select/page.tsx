import { Button } from '@mui/material';
import { demoTenantIds } from '../../src/access/demo-access';
import { getUser } from '../../src/access/session';
import { redirect } from 'next/navigation';
import { IntentLink } from '../../src/intent-link';
import { TENANTS, eligibleProducts, rootTenant } from '#app/configuration/index.ts';
export default async function ScopeSelectionPage() {
    const userId = await getUser();
    if (!userId) redirect('/login');
    const allowedTenantIds = demoTenantIds(userId, TENANTS);
    return (
        <main style={{ maxWidth: 760, margin: '60px auto', padding: 24 }}>
            <h1>Select workspace</h1>
            <p>Signed in as {userId}</p>
            {allowedTenantIds.map((tenantId) => (
                <section key={tenantId}>
                    <h2>
                        {tenantId === rootTenant(tenantId)
                            ? tenantId
                            : `${rootTenant(tenantId)} / ${tenantId}`}
                    </h2>
                    <ul>
                        {eligibleProducts(tenantId).map((productId) => (
                            <li key={productId}>
                                <IntentLink href={`/${tenantId}/${productId}`}>
                                    {productId}
                                </IntentLink>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
            <form action="/api/session/logout" method="post">
                <Button type="submit" variant="outlined">
                    Sign out
                </Button>
            </form>
        </main>
    );
}
