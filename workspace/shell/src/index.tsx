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
const tenantSurface = {
    flex: 1,
    bgcolor: 'background.default',
    color: 'text.primary',
    fontFamily: 'fontFamily',
    '& a:not(.MuiButtonBase-root)': { color: 'primary.main' },
};

function TenantNavigationLayout({
    context,
    brand,
    children,
}: {
    context: AppContext;
    brand: Brand;
    children: ReactNode;
}) {
    const [isNavigationOpen, setIsNavigationOpen] = useState(true);
    const [isOffline, setIsOffline] = useState(false);
    useEffect(() => {
        const update = () => setIsOffline(!navigator.onLine);
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);
    const connectivityNotice = isOffline && (
        <Alert severity="warning">
            You are offline. Keep this page open and retry failed operations when connected.
        </Alert>
    );
    const toggleNavigation = () => setIsNavigationOpen((open) => !open);
    const translate = useTranslations('nav');
    const scopePath = `/${context.tenantId}/${context.productId}`;
    const pathname = usePathname();
    if (pathname === `${scopePath}/application`)
        return (
            <Box sx={tenantSurface}>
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
                        href={scopePath}
                        aria-label="Insurance workspace home"
                        style={{ textDecoration: 'none' }}
                    >
                        {translate('dashboard')}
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
                            aria-label={`Signed in as ${context.userId}`}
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
                            {context.userId.slice(0, 2).toUpperCase()}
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
        <Box sx={tenantSurface}>
            <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
                <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
                    <Button
                        color="primary"
                        onClick={toggleNavigation}
                        aria-expanded={isNavigationOpen}
                        aria-controls="main-nav"
                    >
                        {translate('menu')}
                    </Button>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                        {brand.name} · {context.productId}
                    </Typography>
                    <Typography variant="body2">{context.userId}</Typography>
                    <Button color="primary" href="/select">
                        {translate('switch')}
                    </Button>
                    <form action="/api/session/logout" method="post">
                        <Button color="primary" type="submit">
                            {translate('logout')}
                        </Button>
                    </form>
                </Toolbar>
            </Box>
            <Container maxWidth="lg" sx={{ py: 3 }}>
                {isNavigationOpen && (
                    <Stack
                        component="nav"
                        id="main-nav"
                        aria-label="Main"
                        direction="row"
                        spacing={2}
                        sx={{ mb: 3, flexWrap: 'wrap' }}
                    >
                        <Link href={scopePath}>{translate('dashboard')}</Link>
                        {can(context, 'customer:read') && (
                            <Link href={`${scopePath}/customers`}>{translate('customers')}</Link>
                        )}
                        {can(context, 'application:create') && (
                            <Link href={`${scopePath}/application`}>
                                {translate('application')}
                            </Link>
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
export function TenantApplicationShell({
    context,
    brand,
    children,
}: {
    context: AppContext;
    brand: Brand;
    children: ReactNode;
}) {
    const [isSessionExpired, setIsSessionExpired] = useState(false);
    useEffect(() => {
        const expire = () => setIsSessionExpired(true);
        window.addEventListener(SESSION_EXPIRED_EVENT, expire);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
    }, []);
    const [queryClient] = useState(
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
            void queryClient.cancelQueries();
        },
        [queryClient],
    );
    return (
        <QueryClientProvider client={queryClient}>
            <NextIntlClientProvider locale={context.locale} messages={messages[context.locale]}>
                <DesignProvider brand={brand} baseline={false}>
                    <TenantNavigationLayout context={context} brand={brand}>
                        {children}
                    </TenantNavigationLayout>
                    <SessionExpiredDialog
                        open={isSessionExpired}
                        message="Sign in again. Leaving loses any unsaved changes; pending writes are not automatically retried."
                        onSignIn={() => window.location.assign('/login')}
                    />
                </DesignProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

export { MainBrandLayout } from './branding';
