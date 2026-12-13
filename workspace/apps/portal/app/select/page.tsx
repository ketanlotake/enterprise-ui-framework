// Input: Signed-in user and known tenant/product catalogue.
// Flow: Resolve user; filter allowed tenants; list eligible product links.
// Output: Workspace selection page or login redirect.

import { demoTenantIds } from '../../src/demo-access';
import { getUser } from '../../src/session';
import { redirect } from 'next/navigation';
import { IntentLink } from '../../src/intent-link';
import { TENANTS, eligibleProducts, rootTenant } from '@company/platform-context';
export default async function Select() {
    const user = await getUser();
    if (!user) redirect('/login');
    const allowed = demoTenantIds(user, TENANTS);
    return (
        <main style={{ maxWidth: 760, margin: '60px auto', padding: 24, fontFamily: 'Arial' }}>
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
                <button>Sign out</button>
            </form>
        </main>
    );
}
