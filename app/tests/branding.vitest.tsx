import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useTheme } from '@mui/material';
import { AppButton, createBrandTheme, DesignProvider } from '#framework/design-system/index.tsx';
import { MainBrandLayout } from '#app/shell/index.tsx';
import { mainBrand, resolveTenantPolicy } from '#app/configuration/index.ts';

function Probe() {
    const theme = useTheme();
    return <span data-testid="tenant-primary">{theme.palette.primary.main}</span>;
}

test('main header and footer stay outside the tenant theme', () => {
    const tenant = resolveTenantPolicy('delta-12', 'life').brand;
    const { rerender } = render(
        <MainBrandLayout brand={mainBrand}>
            <DesignProvider brand={tenant} baseline={false}>
                <Probe />
                <AppButton>Continue</AppButton>
            </DesignProvider>
        </MainBrandLayout>,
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
        <MainBrandLayout brand={mainBrand}>
            <DesignProvider brand={resolveTenantPolicy('alpha', 'life').brand} baseline={false}>
                <Probe />
            </DesignProvider>
        </MainBrandLayout>,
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
