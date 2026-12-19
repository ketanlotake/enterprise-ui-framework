import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import { mainBrand } from '#app/configuration/catalogue/main-brand.ts';
import { MainBrandLayout } from '#app/shell/index.tsx';
export const metadata = {
    title: 'Enterprise UI starter',
    description: 'Multi-tenant reference application',
};
export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body style={{ margin: 0 }}>
                <AppRouterCacheProvider>
                    <MainBrandLayout brand={mainBrand}>{children}</MainBrandLayout>
                </AppRouterCacheProvider>
            </body>
        </html>
    );
}
