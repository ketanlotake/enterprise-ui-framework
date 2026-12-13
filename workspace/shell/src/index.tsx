'use client';
// Input: Authorized workspace context, brand and page children.
// Flow: Install scoped providers and compose navigation and shell around the page.
// Output: Branded portal shell with provider context.

import { useState, useEffect, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DesignProvider, type Brand } from '@company/design-system';
import { can, type AppContext } from '@workspace/scope';
import { createWorkspaceQueryClient } from '@framework/runtime';
function Navigation({
    ctx,
    brand,
    children,
}: {
    ctx: AppContext;
    brand: Brand;
    children: ReactNode;
}) {
    const [navOpen, setNavOpen] = useState(true);
    const toggle = () => setNavOpen((open) => !open);
    const t = useTranslations('nav');
    const base = `/${ctx.tenantId}/${ctx.productId}`;
    const pathname = usePathname();
    if (pathname === `${base}/application`)
        return (
            <Box sx={{ minHeight: '100vh', bgcolor: '#f6f7fa', color: 'text.primary' }}>
                <Box
                    component="header"
                    sx={{
                        bgcolor: '#fff',
                        borderBottom: '1px solid #e5e9f0',
                        px: { xs: 2, sm: 4 },
                        py: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 2,
                    }}
                >
                    <Link
                        href={base}
                        aria-label="Insurance workspace home"
                        style={{
                            color: 'inherit',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 10,
                        }}
                    >
                        <Box
                            component="span"
                            aria-hidden="true"
                            sx={{
                                bgcolor: '#111827',
                                color: '#fff',
                                width: 32,
                                height: 32,
                                borderRadius: '50%',
                                display: 'grid',
                                placeItems: 'center',
                            }}
                        >
                            ✓
                        </Box>
                        <Typography
                            component="span"
                            sx={{
                                fontWeight: 750,
                                fontSize: { xs: 18, sm: 21 },
                                letterSpacing: '-.04em',
                            }}
                        >
                            Insurance.
                        </Typography>
                    </Link>
                    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ overflowWrap: 'anywhere', textAlign: 'right' }}
                        >
                            {brand.name}
                        </Typography>
                        <Box
                            component="span"
                            aria-label={`Signed in as ${ctx.userId}`}
                            sx={{
                                width: 36,
                                height: 36,
                                borderRadius: '50%',
                                bgcolor: '#e8ebf2',
                                flexShrink: 0,
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: 13,
                                fontWeight: 600,
                            }}
                        >
                            {ctx.userId.slice(0, 2).toUpperCase()}
                        </Box>
                    </Stack>
                </Box>
                <Container
                    component="main"
                    maxWidth="xl"
                    sx={{ py: { xs: 3, sm: 4 }, px: { xs: 2, sm: 4, lg: 6 } }}
                >
                    {children}
                </Container>
            </Box>
        );
    return (
        <>
            <AppBar position="static">
                <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
                    <Button
                        color="inherit"
                        onClick={toggle}
                        aria-expanded={navOpen}
                        aria-controls="main-nav"
                    >
                        {t('menu')}
                    </Button>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                        {brand.name} · {ctx.productId}
                    </Typography>
                    <Typography variant="body2">{ctx.userId}</Typography>
                    <Button color="inherit" href="/select">
                        {t('switch')}
                    </Button>
                    <form action="/api/session/logout" method="post">
                        <Button color="inherit" type="submit">
                            {t('logout')}
                        </Button>
                    </form>
                </Toolbar>
            </AppBar>
            <Container maxWidth="lg" sx={{ py: 3 }}>
                {navOpen && (
                    <Stack
                        component="nav"
                        id="main-nav"
                        aria-label="Main"
                        direction="row"
                        spacing={2}
                        sx={{ mb: 3, flexWrap: 'wrap' }}
                    >
                        <Link href={base}>{t('dashboard')}</Link>
                        {can(ctx, 'customer:read') && (
                            <Link href={`${base}/customers`}>{t('customers')}</Link>
                        )}
                        {can(ctx, 'application:create') && (
                            <Link href={`${base}/application`}>{t('application')}</Link>
                        )}
                    </Stack>
                )}
                <Box component="main">{children}</Box>
            </Container>
        </>
    );
}
const messages = {
    en: {
        nav: {
            menu: 'Menu',
            switch: 'Switch workspace',
            logout: 'Sign out',
            dashboard: 'Dashboard',
            customers: 'Customers',
            application: 'New application',
        },
    },
    ja: {
        nav: {
            menu: 'メニュー',
            switch: '切替',
            logout: 'ログアウト',
            dashboard: 'ダッシュボード',
            customers: '顧客',
            application: '新規申込',
        },
    },
};
export function PlatformProviders({
    ctx,
    brand,
    children,
}: {
    ctx: AppContext;
    brand: Brand;
    children: ReactNode;
}) {
    const [query] = useState(createWorkspaceQueryClient);
    useEffect(
        () => () => {
            void query.cancelQueries();
        },
        [query],
    );
    return (
        <QueryClientProvider client={query}>
            <NextIntlClientProvider locale={ctx.locale} messages={messages[ctx.locale]}>
                <DesignProvider brand={brand}>
                    <Navigation ctx={ctx} brand={brand}>
                        {children}
                    </Navigation>
                </DesignProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}
