// Input: Next.js root layout children.
// Flow: Wrap the page in the root document layout.
// Output: HTML document containing portal content.

import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
export const metadata = {
    title: 'Enterprise UI starter',
    description: 'Multi-tenant reference application',
};
export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body style={{ margin: 0 }}>
                <AppRouterCacheProvider>{children}</AppRouterCacheProvider>
            </body>
        </html>
    );
}
