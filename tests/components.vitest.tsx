import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppButton } from '@company/design-system';
import { resolveScreen } from '@company/screen-engine';
import { baseApplication } from '@company/application';
import { lifeOverride } from '@company/life';
import { healthOverride } from '@company/health';
import { tenantOverrides, combinationOverrides } from '@company/tenants';
import { TENANTS, PRODUCTS } from '@company/platform-context';
test('accessible design-system button', () => { render(<AppButton>Continue</AppButton>); expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled(); });
for (const tenant of TENANTS)
    for (const product of PRODUCTS)
        test(`${tenant}/${product} composition`, () => { const cfg = resolveScreen(baseApplication, [product === 'life' ? lifeOverride : healthOverride, tenantOverrides[tenant], combinationOverrides[`${tenant}:${product}`] ?? {}]); const ids = cfg.sections.map(s => s.id); expect(ids).toContain(`${product}Coverage`); expect(ids.includes('employment')).toBe(tenant === 'beta'); });
