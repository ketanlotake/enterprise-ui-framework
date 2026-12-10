import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './workspace/tests/e2e', use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' }, webServer: { command: 'pnpm dev', url: 'http://localhost:3000/login', reuseExistingServer: !process.env.CI, timeout: 120000 } });
