"use client";
import { createContext, useContext, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createStore, useStore } from 'zustand';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material';
import Link from 'next/link';
import { DesignProvider, type Brand } from '@company/design-system';
import { can, type AppContext } from '@company/platform-context';
const Context = createContext<AppContext | null>(null);
export function useAppContext() { const ctx = useContext(Context); if (!ctx)
    throw new Error('App context missing'); return ctx; }
function createUiStore() { return createStore<{
    navOpen: boolean;
    toggle: () => void;
}>(set => ({ navOpen: true, toggle: () => set(s => ({ navOpen: !s.navOpen })) })); }
const UiContext = createContext<ReturnType<typeof createUiStore> | null>(null);
function Navigation({ brand, children }: {
    brand: Brand;
    children: ReactNode;
}) {
    const ctx = useAppContext();
    const store = useContext(UiContext)!;
    const navOpen = useStore(store, s => s.navOpen);
    const toggle = useStore(store, s => s.toggle);
    const t = useTranslations('nav');
    const base = `/${ctx.tenantId}/${ctx.productId}`;
    return <><AppBar position="static"><Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}><Button color="inherit" onClick={toggle} aria-expanded={navOpen} aria-controls="main-nav">{t('menu')}</Button><Typography variant="h6" sx={{ flexGrow: 1 }}>{brand.name} · {ctx.productId}</Typography><Typography variant="body2">{ctx.userId}</Typography><Button color="inherit" href="/select">{t('switch')}</Button><form action="/api/session/logout" method="post"><Button color="inherit" type="submit">{t('logout')}</Button></form></Toolbar></AppBar><Container maxWidth="lg" sx={{ py: 3 }}>{navOpen && <Stack component="nav" id="main-nav" aria-label="Main" direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap' }}><Link href={base}>{t('dashboard')}</Link>{can(ctx, 'customer:read') && <Link href={`${base}/customers`}>{t('customers')}</Link>}{can(ctx, 'application:create') && <Link href={`${base}/application`}>{t('application')}</Link>}</Stack>}<Box component="main">{children}</Box></Container></>;
}
const messages = { en: { nav: { menu: 'Menu', switch: 'Switch workspace', logout: 'Sign out', dashboard: 'Dashboard', customers: 'Customers', application: 'New application' } }, ja: { nav: { menu: 'メニュー', switch: '切替', logout: 'ログアウト', dashboard: 'ダッシュボード', customers: '顧客', application: '新規申込' } } };
export function PlatformProviders({ ctx, brand, children }: {
    ctx: AppContext;
    brand: Brand;
    children: ReactNode;
}) {
    const [query] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: 1 } } }));
    const [ui] = useState(createUiStore);
    return <Context.Provider value={ctx}><UiContext.Provider value={ui}><QueryClientProvider client={query}><NextIntlClientProvider locale={ctx.locale} messages={messages[ctx.locale]}><DesignProvider brand={brand}><Navigation brand={brand}>{children}</Navigation></DesignProvider></NextIntlClientProvider></QueryClientProvider></UiContext.Provider></Context.Provider>;
}
