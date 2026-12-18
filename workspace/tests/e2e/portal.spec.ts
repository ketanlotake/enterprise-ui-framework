import { test, expect } from '@playwright/test';
import { mainBrand } from '../../tenants/catalogue/src/configuration/main-brand';
import delta12 from '../../tenants/catalogue/src/configuration/tenants/delta/sub-tenants/delta-12/tenant';

function cssRgb(hex: string) {
    const value = Number.parseInt(hex.slice(1), 16);
    return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
}
async function login(page: import('@playwright/test').Page, user: 'alice' | 'bob' = 'alice') {
    await page.goto('/login');
    await page.getByLabel('Demo user').selectOption(user);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/select/);
}
test('tablet registration, review, edit and actual submission', async ({ page }) => {
    await login(page);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto('/beta/health/application');
    await expect(page.getByRole('heading', { name: 'Information Registration' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Beta health application' })).toBeVisible();
    const progress = page.getByRole('list', { name: 'Application progress' });
    const currentStage = progress.locator('[aria-current="step"]');
    await expect(currentStage).toContainText('Information Registration');
    let writes = 0;
    page.on('request', (req) => {
        if (req.method() === 'POST' && req.headers()['next-action']) writes++;
    });
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    await expect(
        page.getByText('Please complete or correct the required fields before continuing.'),
    ).toBeVisible();
    await page.getByLabel(/Full name/).fill('Playwright Customer');
    await page.getByLabel(/Email/).fill('playwright@example.test');
    await page.getByLabel(/Address/).fill('Tokyo');
    await page.getByLabel(/Insured person name/).fill('Sample Insured');
    await page.getByLabel(/Agent code/).fill('AG001');
    await page.getByLabel(/Employer/).fill('Example Inc');
    await page.getByRole('combobox', { name: /Coverage/ }).click();
    await page.getByRole('option', { name: 'Premium' }).click();
    const transition = page.waitForResponse(
        (response) =>
            response.request().method() === 'POST' &&
            Boolean(response.request().headers()['next-action']),
    );
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    const response = await transition;
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/x-component');
    await expect(page.getByRole('heading', { name: 'Confirm Your Information' })).toBeVisible();
    await expect(currentStage).toContainText('Confirmation');
    await expect(page.getByText('Playwright Customer', { exact: true })).toBeVisible();
    await expect(page.getByText('Premium', { exact: true })).toBeVisible();
    expect(writes).toBe(1);
    await expect(page).toHaveURL(/workflowId=[0-9a-f-]+/);
    const resumeUrl = page.url();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Confirm Your Information' })).toBeVisible();
    await expect(currentStage).toContainText('Confirmation');
    await expect(page.getByText('Playwright Customer', { exact: true })).toBeVisible();
    expect(writes).toBe(1);
    await expect(page.getByRole('button', { name: 'Send for review' })).toBeDisabled();
    await page.getByRole('button', { name: 'Edit Contractor Information' }).click();
    await expect(page.getByLabel(/Full name/)).toHaveValue('Playwright Customer');
    await page.goto(resumeUrl);
    await expect(page.getByLabel(/Full name/)).toHaveValue('Playwright Customer');
    await expect(currentStage).toContainText('Information Registration');
    await page.getByLabel(/Address/).fill('Tokyo, Japan');
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    await expect(page.getByText('Tokyo, Japan', { exact: true })).toBeVisible();
    expect(writes).toBe(3);
    for (const size of [
        { width: 820, height: 1180 },
        { width: 390, height: 844 },
    ]) {
        await page.setViewportSize(size);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth + 1,
            ),
        ).toBe(true);
    }
    await page.getByRole('checkbox', { name: /I confirm/ }).check();
    await page.getByRole('button', { name: 'Send for review' }).click();
    await expect(page.getByRole('heading', { name: 'Application confirmed.' })).toBeVisible();
    await expect(currentStage).toContainText('Completion');
    await expect(page.getByText(/Application saved:/)).toBeVisible();
    expect(writes).toBe(4);
    await page.getByRole('button', { name: /View application details/ }).click();
    await expect(page.getByRole('heading', { name: 'Application Details' })).toBeVisible();
    await page.goto(resumeUrl);
    await expect(page.getByRole('heading', { name: 'Application Details' })).toBeVisible();
    await expect(currentStage).toContainText('Completion');
    await expect(page.getByText('Tokyo, Japan', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Contractor Information' })).toHaveCount(0);
    await page.goto('/beta/health/customers');
    await expect(page.getByText('Playwright Customer').first()).toBeVisible();
});
test('read-only user cannot bypass tenant authorization', async ({ page }) => {
    await login(page, 'bob');
    await page.goto('/beta/life');
    await expect(page.getByRole('link', { name: 'New application' })).toHaveCount(0);
    const forbidden = await page.request.get('/api/alpha/life/customers');
    expect(forbidden.status()).toBe(403);
    const write = await page.request.post('/api/beta/life/applications', {
        headers: { Origin: 'http://localhost:3000' },
        data: {
            name: 'Test',
            email: 'a@example.test',
            address: 'Tokyo',
            insuredPersonName: 'Sample Insured',
            agentCode: 'AG001',
            coverage: '10m',
            payment: 'monthly',
            employer: 'Test',
        },
    });
    expect(write.status()).toBe(403);
});

test('scoped templates render on tablet and preserve mandatory coverage', async ({ page }) => {
    await login(page);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto('/alpha/life/application');
    await expect(page.locator('[data-screen-template="registration-two-column"]')).toBeVisible();
    await page.goto('/delta-13/life/application');
    await expect(page.locator('[data-screen-template="registration-single-column"]')).toBeVisible();
    await page.goto('/delta-12/life/application');
    await expect(page.locator('[data-screen-template="registration-tabbed"]')).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCSS('background-color', cssRgb(mainBrand.primary));
    await expect(page.getByRole('contentinfo')).toHaveCSS(
        'background-color',
        cssRgb(mainBrand.primary),
    );
    await expect(page.getByRole('button', { name: 'Next: Confirmation' })).toHaveCSS(
        'background-color',
        cssRgb(delta12.brand.primary),
    );
    await page.getByLabel(/Full name/).fill('Scoped draft');
    await page.getByRole('tab', { name: 'Policy Design' }).click();
    await expect(page.getByRole('radio', { name: 'Australian dollar (AUD)' })).toBeChecked();
    await page.getByRole('tab', { name: 'Coverage' }).click();
    await expect(page.getByRole('combobox', { name: /Coverage/ })).toBeVisible();
    await page.getByRole('tab', { name: 'Contractor Information' }).click();
    await expect(page.getByLabel(/Full name/)).toHaveValue('Scoped draft');
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    await expect(page.getByText(/Please complete or correct/)).toBeVisible();
    await expect(page.getByRole('combobox', { name: /Coverage/ })).toBeVisible();
    for (const size of [
        { width: 820, height: 1180 },
        { width: 390, height: 844 },
    ]) {
        await page.setViewportSize(size);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth + 1,
            ),
        ).toBe(true);
    }
});

test('tabbed Life workflow reviews, edits coverage and submits once', async ({ page }) => {
    await login(page);
    await page.goto('/delta-12/life/application');
    let writes = 0;
    page.on('request', (req) => {
        if (req.method() === 'POST' && req.headers()['next-action']) writes++;
    });
    await page.getByLabel(/Full name/).fill('Tabbed Life Customer');
    await page.getByLabel(/Email/).fill('tabbed-life@example.test');
    await page.getByLabel(/Address/).fill('Tokyo');
    await page.getByRole('tab', { name: 'Insured Person Information' }).click();
    await page.getByLabel(/Insured person name/).fill('Life Insured');
    await page.getByRole('tab', { name: 'Agent Information' }).click();
    await page.getByLabel(/Advisor code/).fill('AG12');
    await page.getByRole('tab', { name: 'Policy Design' }).click();
    await page.getByLabel(/Premium effective date/).fill('2026-12-10');
    await page.getByRole('radio', { name: 'Japanese yen (JPY)' }).check();
    for (const option of [
        'Optional receipt course',
        '10 years — rate reset',
        'No rider — selected currency',
        'Enter premium directly',
    ]) {
        await page.getByRole('radio', { name: option, exact: true }).check();
    }
    await page.getByLabel(/Single-payment premium/).fill('1000000');
    await page.getByRole('tab', { name: 'Coverage' }).click();
    await page.getByRole('combobox', { name: /Coverage/ }).click();
    await page.getByRole('option', { name: '¥20 million' }).click();
    await page.getByLabel(/Employer/).fill('Example Inc');
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    await expect(page.locator('[data-screen-template="confirmation-tabbed"]')).toBeVisible();
    expect(writes).toBe(1);
    await page.getByRole('tab', { name: 'Policy Design Details' }).click();
    await expect(page.getByText('1000000 JPY')).toBeVisible();
    await page.getByRole('tab', { name: 'Coverage' }).click();
    await page.getByRole('button', { name: 'Edit product information' }).click();
    await expect(page.getByRole('tab', { name: 'Coverage' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    await expect(page.getByLabel(/Employer/)).toHaveValue('Example Inc');
    await page.getByRole('button', { name: 'Next: Confirmation' }).click();
    await expect(page.locator('[data-screen-template="confirmation-tabbed"]')).toBeVisible();
    expect(writes).toBe(3);
    await page.getByRole('checkbox', { name: /I confirm/ }).check();
    await page.getByRole('button', { name: /Submit application|Send for review/ }).click();
    await expect(page.locator('[data-screen-template="completion-wide"]')).toBeVisible();
    expect(writes).toBe(4);
    await page.getByRole('button', { name: /View application details/ }).click();
    await expect(page.locator('[data-screen-template="confirmation-tabbed"]')).toBeVisible();
    await page.getByRole('tab', { name: 'Coverage' }).click();
    await expect(page.getByRole('button', { name: 'Edit product information' })).toHaveCount(0);
});

test('Life reference form has aligned responsive groups and no sample quote values', async ({
    page,
}) => {
    await login(page);
    await page.goto('/alpha/life/application');
    for (const size of [
        { width: 1180, height: 820 },
        { width: 820, height: 1180 },
        { width: 390, height: 844 },
    ]) {
        await page.setViewportSize(size);
        await expect(page.getByRole('heading', { name: 'Premium Settings' })).toBeVisible();
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth + 1,
            ),
        ).toBe(true);
    }
    await expect(page.getByRole('radio', { name: 'Australian dollar (AUD)' })).toHaveCount(0);
    await page.getByRole('radio', { name: 'US dollar (USD)', exact: true }).check();
    await page.getByRole('radio', { name: 'Enter premium directly', exact: true }).check();
    await expect(page.getByLabel(/Single-payment premium/)).toHaveValue('');
    await expect(page.getByLabel(/Foreign exchange rate/)).toHaveValue('');
    await expect(page.getByLabel(/Accumulation interest rate/)).toHaveValue('');
    await expect(page.getByText(/USD 400,000/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Get insurer TTM rate' })).toBeDisabled();
});
