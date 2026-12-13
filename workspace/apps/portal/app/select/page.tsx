import { Button } from '@mui/material';
import { demoTenantIds } from '../../src/access/demo-access';
import { getUser } from '../../src/access/session';
import { redirect } from 'next/navigation';
import { IntentLink } from '../../src/intent-link';
import { TENANTS, eligibleProducts, rootTenant } from '@company/platform-context';
export default async function Select() {
    const user = await getUser();
    if (!user) redirect('/login');
    const allowed = demoTenantIds(user, TENANTS);
    return (
        <main style={{ maxWidth: 760, margin: '60px auto', padding: 24 }}>
            <h1>Select workspace</h1>
            <p>Signed in as {user}</p>
            {allowed.map((t) => (
                <section key={t}>
                    <h2>{t === rootTenant(t) ? t : `${rootTenant(t)} / ${t}`}</h2>
                    <ul>
                        {eligibleProducts(t).map((p) => (
                            <li key={p}>
                                <IntentLink href={`/${t}/${p}`}>{p}</IntentLink>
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
