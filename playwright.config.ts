import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './workspace/tests/e2e',
    use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' },
    webServer: {
        command: process.env.E2E_DEV === '1' ? 'pnpm dev' : 'pnpm start',
        url: 'http://localhost:3000/login',
        reuseExistingServer: process.env.E2E_REUSE_SERVER === '1',
        timeout: 120000,
    },
});
