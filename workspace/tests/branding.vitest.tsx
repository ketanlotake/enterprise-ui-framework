import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useTheme } from '@mui/material';
import { AppButton, createBrandTheme, DesignProvider } from '@company/design-system';
import { DashboardScreen } from '@workspace/dashboard';
import { BrandShell } from '@company/platform-shell';
import {
    mainBrand,
    resolveTenantPolicy,
    resolvePageConfiguration,
} from '@company/platform-context';
import type { AppContext } from '@workspace/scope';

function Probe() {
    const theme = useTheme();
    return <span data-testid="tenant-primary">{theme.palette.primary.main}</span>;
}

test('main header and footer stay outside the tenant theme', () => {
    const tenant = resolveTenantPolicy('delta-12', 'life').brand;
    const { rerender } = render(
        <BrandShell brand={mainBrand}>
            <DesignProvider brand={tenant} baseline={false}>
                <Probe />
                <AppButton>Continue</AppButton>
            </DesignProvider>
        </BrandShell>,
    );
    expect(screen.getByRole('banner')).toHaveTextContent(mainBrand.name);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(mainBrand.name);
    expect(screen.getByRole('banner')).toHaveStyle({ backgroundColor: mainBrand.primary });
    expect(screen.getByRole('contentinfo')).toHaveStyle({ backgroundColor: mainBrand.primary });
    expect(screen.getByTestId('tenant-primary')).toHaveTextContent(tenant.primary);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
    // MUI uses CSS custom properties for contained button colors. JSDOM cannot reliably
    // resolve them; the browser regression verifies the actual computed background.
    expect(screen.getByRole('button', { name: 'Continue' })).toHaveClass(
        'MuiButton-containedPrimary',
    );
    rerender(
        <BrandShell brand={mainBrand}>
            <DesignProvider brand={resolveTenantPolicy('alpha', 'life').brand} baseline={false}>
                <Probe />
            </DesignProvider>
        </BrandShell>,
    );
    expect(screen.getByTestId('tenant-primary')).toHaveTextContent(mainBrand.primary);
    expect(screen.getByRole('banner')).toHaveTextContent(mainBrand.name);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(mainBrand.name);
});

test('theme maps centrally resolved tokens to standard MUI controls', () => {
    const brand = resolveTenantPolicy('delta-12', 'life').brand;
    const theme = createBrandTheme(brand);
    expect(theme.palette.primary.main).toBe(brand.primary);
    expect(theme.palette.background.paper).toBe(brand.surface);
    expect(theme.palette.divider).toBe(brand.border);
    expect(theme.shape.borderRadius).toBe(brand.radius);
    expect(theme.typography.fontFamily).toBe(brand.fontFamily);
});

test('dashboard uses the authorized Japanese locale for owned labels', () => {
    const ctx: AppContext = {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'reviewer',
        permissions: ['customer:read'],
        locale: 'ja',
    };
    render(
        <DashboardScreen
            ctx={ctx}
            count={12}
            configuration={resolvePageConfiguration(ctx, 'A104')}
        />,
    );
    expect(screen.getByText('ダッシュボード')).toBeInTheDocument();
    expect(screen.getByText('顧客数: 12')).toBeInTheDocument();
    expect(screen.getByText('顧客数: 12').closest('[lang]')).toHaveAttribute('lang', 'ja');
});
