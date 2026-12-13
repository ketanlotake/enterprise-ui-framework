import { test, expect, type Browser, type BrowserContext } from '@playwright/test';
type Sample = {
    scope: string;
    cache: string;
    ttfb: number;
    fcp: number | null;
    formReady: number;
    jsTransferBytes: number;
    jsDecodedBytes: number;
    jsResources: number;
};
const budget = (key: string, fallback: number) => {
    const n = Number(process.env[key] ?? fallback);
    if (!Number.isFinite(n) || n <= 0) throw Error('Invalid budget ' + key);
    return n;
};
const readyBudget = budget('PERF_FORM_READY_MS', 5000),
    jsBudget = budget('PERF_JS_DECODED_BYTES', 5_000_000),
    ttfbBudget = budget('PERF_TTFB_MS', 2000);
async function login(context: BrowserContext) {
    const response = await context.request.post('http://localhost:3000/api/session/login', {
        form: { user: 'alice' },
        headers: { Origin: 'http://localhost:3000' },
        maxRedirects: 0,
    });
    expect(response.status()).toBe(303);
}
async function collect(browser: Browser, scope: string): Promise<Sample[]> {
    const context = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    try {
        await login(context);
        const page = await context.newPage(),
            samples: Sample[] = [];
        for (const cache of ['cold-browser', 'warm-browser']) {
            const start = Date.now(),
                response = await page.goto('/' + scope + '/application', {
                    waitUntil: 'domcontentloaded',
                });
            expect(response?.status()).toBe(200);
            await expect(
                page.getByRole('heading', { name: 'Information Registration' }),
            ).toBeVisible();
            const fullName = page.getByLabel(/Full name/);
            await expect(fullName).toBeEditable();
            // Real interaction: expand/collapse verifies hydrated event handlers, not just SSR markup.
            const accordion = page.getByRole('button', { name: 'Insured Person Information' });
            const tab = page.getByRole('tab', { name: 'Insured Person Information' });
            if (await tab.count()) {
                await tab.click();
                await expect(page.getByLabel(/Insured person name/)).toBeVisible();
                await page.getByRole('tab', { name: 'Contractor Information' }).click();
            } else {
                await expect(accordion).toHaveAttribute('aria-expanded', 'false');
                await accordion.click();
                await expect(accordion).toHaveAttribute('aria-expanded', 'true');
                await expect(page.getByLabel(/Insured person name/)).toBeVisible();
            }
            const formReady = Date.now() - start;
            const metrics = await page.evaluate(() => {
                const nav = performance.getEntriesByType(
                    'navigation',
                )[0] as PerformanceNavigationTiming;
                const fcp =
                    performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
                const js = (
                    performance.getEntriesByType('resource') as PerformanceResourceTiming[]
                ).filter((r) => new URL(r.name).pathname.endsWith('.js'));
                return {
                    ttfb: nav.responseStart - nav.startTime,
                    fcp,
                    jsTransferBytes: js.reduce((n, r) => n + r.transferSize, 0),
                    jsDecodedBytes: js.reduce((n, r) => n + r.decodedBodySize, 0),
                    jsResources: js.length,
                };
            });
            samples.push({ scope, cache, formReady, ...metrics });
        }
        return samples;
    } finally {
        await context.close();
    }
}
test('production first-render and repeat-navigation budgets', async ({ browser }, testInfo) => {
    test.setTimeout(120_000);
    const samples: Sample[] = [];
    for (const scope of ['alpha/life', 'delta-12/life', 'beta/health'])
        samples.push(...(await collect(browser, scope)));
    console.table(samples);
    await testInfo.attach('first-render-results', {
        body: samples
            .map((s) =>
                Object.entries(s)
                    .map(([k, v]) => k + '=' + v)
                    .join(', '),
            )
            .join('\n'),
        contentType: 'text/plain',
    });
    for (const s of samples) {
        expect(s.formReady, s.scope + ' ' + s.cache + ' form ready').toBeLessThan(readyBudget);
        expect(s.ttfb, s.scope + ' ' + s.cache + ' TTFB').toBeLessThan(ttfbBudget);
        expect(s.jsDecodedBytes, s.scope + ' ' + s.cache + ' decoded JS').toBeLessThan(jsBudget);
    }
});

test('production committed transition latency, RSC response and network budget', async ({
    browser,
}, testInfo) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    try {
        await login(context);
        const page = await context.newPage();
        page.setDefaultTimeout(15_000);
        await page.goto('/beta/health/application');
        await page.getByRole('button', { name: /Next: Confirmation/ }).click();
        await expect(
            page.getByText('Please complete or correct the required fields before continuing.'),
        ).toBeVisible();
        await page.getByLabel(/Full name/).fill('Performance sample');
        await page.getByLabel(/Email/).fill('performance@example.test');
        await page.getByLabel(/Address/).fill('Tokyo');
        await page.getByLabel(/Insured person name/).fill('Sample Insured');
        await page.getByLabel(/Agent code/).fill('AG001');
        await page.getByLabel(/Employer/).fill('Example Inc');
        await page.getByRole('combobox', { name: /Coverage/ }).click();
        await page.getByRole('option', { name: 'Premium' }).click();
        let writes = 0;
        page.on('request', (request) => {
            if (request.method() === 'POST' && request.headers()['next-action']) writes++;
        });
        const results: {
            action: string;
            readyMs: number;
            decodedRscBytes: number;
            writes: number;
        }[] = [];
        async function transition(action: string, button: RegExp, destination: string) {
            const previous = writes;
            const start = Date.now();
            const pending = page.waitForResponse(
                (response) =>
                    response.request().method() === 'POST' &&
                    Boolean(response.request().headers()['next-action']),
            );
            await page.getByRole('button', { name: button }).click();
            const response = await pending;
            await expect(page.getByRole('heading', { name: destination })).toBeVisible();
            const readyMs = Date.now() - start;
            expect(response.ok()).toBe(true);
            expect(response.headers()['content-type']).toContain('text/x-component');
            const decodedRscBytes = (await response.body()).byteLength;
            expect(readyMs).toBeLessThan(budget('PERF_TRANSITION_READY_MS', 5000));
            expect(decodedRscBytes).toBeLessThan(budget('PERF_TRANSITION_RSC_BYTES', 1_000_000));
            expect(writes - previous).toBe(1);
            results.push({ action, readyMs, decodedRscBytes, writes: writes - previous });
        }
        await transition('NEXT', /Next: Confirmation/, 'Confirm Your Information');
        await transition('BACK', /Edit Contractor Information/, 'Information Registration');
        await transition('NEXT after edit', /Next: Confirmation/, 'Confirm Your Information');
        await page.getByRole('checkbox', { name: /I confirm/ }).check();
        await transition('SUBMIT', /Send for review/, 'Application confirmed.');
        await testInfo.attach('transition-results', {
            body: JSON.stringify(results, null, 2),
            contentType: 'application/json',
        });
        console.table(results);
    } finally {
        await context.close();
    }
});
