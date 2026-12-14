'use client';
import { useState, useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { Alert, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DesignProvider, SessionExpiredDialog, type Brand } from '@company/design-system';
import { SESSION_EXPIRED_EVENT } from '@framework/contracts';
import { can, type AppContext } from '@workspace/scope';
const workspaceSurface = {
    flex: 1,
    bgcolor: 'background.default',
    color: 'text.primary',
    fontFamily: 'fontFamily',
    '& a:not(.MuiButtonBase-root)': { color: 'primary.main' },
};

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
    const [offline, setOffline] = useState(false);
    useEffect(() => {
        const update = () => setOffline(!navigator.onLine);
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);
    const connectivityNotice = offline && (
        <Alert severity="warning">
            You are offline. Keep this page open and retry failed operations when connected.
        </Alert>
    );
    const toggle = () => setNavOpen((open) => !open);
    const t = useTranslations('nav');
    const base = `/${ctx.tenantId}/${ctx.productId}`;
    const pathname = usePathname();
    if (pathname === `${base}/application`)
        return (
            <Box sx={workspaceSurface}>
                <Box
                    sx={{
                        bgcolor: 'background.paper',
                        borderBottom: 1,
                        borderColor: 'divider',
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
                        style={{ textDecoration: 'none' }}
                    >
                        {t('dashboard')}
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
                                bgcolor: 'action.selected',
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
                    {connectivityNotice}
                    {children}
                </Container>
            </Box>
        );
    return (
        <Box sx={workspaceSurface}>
            <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
                <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
                    <Button
                        color="primary"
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
                    <Button color="primary" href="/select">
                        {t('switch')}
                    </Button>
                    <form action="/api/session/logout" method="post">
                        <Button color="primary" type="submit">
                            {t('logout')}
                        </Button>
                    </form>
                </Toolbar>
            </Box>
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
                <Box component="main">
                    {connectivityNotice}
                    {children}
                </Box>
            </Container>
        </Box>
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
    const [expired, setExpired] = useState(false);
    useEffect(() => {
        const expire = () => setExpired(true);
        window.addEventListener(SESSION_EXPIRED_EVENT, expire);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
    }, []);
    const [query] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: { staleTime: 0, gcTime: 0, retry: false },
                    mutations: { retry: false, gcTime: 0 },
                },
            }),
    );
    useEffect(
        () => () => {
            void query.cancelQueries();
        },
        [query],
    );
    return (
        <QueryClientProvider client={query}>
            <NextIntlClientProvider locale={ctx.locale} messages={messages[ctx.locale]}>
                <DesignProvider brand={brand} baseline={false}>
                    <Navigation ctx={ctx} brand={brand}>
                        {children}
                    </Navigation>
                    <SessionExpiredDialog
                        open={expired}
                        message="Sign in again. Leaving loses any unsaved changes; pending writes are not automatically retried."
                        onSignIn={() => window.location.assign('/login')}
                    />
                </DesignProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

export { BrandShell } from './branding';
