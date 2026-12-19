import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './workspace/tests/performance',
    testMatch: 'first-render.spec.ts',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    use: {
        baseURL: 'http://localhost:3000',
        viewport: { width: 1180, height: 820 },
        trace: 'retain-on-failure',
    },
    webServer: {
        command: 'pnpm start',
        url: 'http://localhost:3000/login',
        reuseExistingServer: false,
        timeout: 120000,
    },
    reporter: [
        ['list'],
        ['html', { outputFolder: 'playwright-performance-report', open: 'never' }],
    ],
});
