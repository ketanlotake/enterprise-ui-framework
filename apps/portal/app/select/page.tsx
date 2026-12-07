import { getUser } from '../../src/session';
import { redirect } from 'next/navigation';
import Link from 'next/link';
export default async function Select() { const user = await getUser(); if (!user)
    redirect('/login'); return <main style={{ maxWidth: 620, margin: '60px auto', padding: 24, fontFamily: 'Arial' }}><h1>Select workspace</h1><p>Signed in as {user}</p>{(user === 'alice' ? ['alpha', 'beta'] : ['beta']).map(t => <section key={t}><h2>{t}</h2><ul>{['life', 'health'].map(p => <li key={p}><Link href={`/${t}/${p}`}>{p}</Link></li>)}</ul></section>)}<form action="/api/session/logout" method="post"><button>Sign out</button></form></main>; }
