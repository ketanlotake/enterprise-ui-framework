'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Box, Container, Typography } from '@mui/material';
import { DesignProvider, type Brand } from '#framework/design-system/index.tsx';

/** Main-brand chrome surrounds all tenant providers and public pages. */
export function MainBrandLayout({ brand, children }: { brand: Brand; children: ReactNode }) {
    const chrome = {
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        '& a': { color: 'inherit' },
    };

    return (
        <DesignProvider brand={brand}>
            <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
                <Box component="header" sx={chrome}>
                    <Container maxWidth="xl" sx={{ py: 2 }}>
                        <Typography
                            component={Link}
                            href="/"
                            variant="h6"
                            sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 750 }}
                        >
                            {brand.name}
                        </Typography>
                    </Container>
                </Box>
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</Box>
                <Box component="footer" sx={chrome}>
                    <Container maxWidth="xl" sx={{ py: 2 }}>
                        <Typography variant="body2">{brand.name}</Typography>
                    </Container>
                </Box>
            </Box>
        </DesignProvider>
    );
}
