// Input: Workspace test paths, aliases and environment settings.
// Flow: Configure Vite/Vitest resolution, test discovery and setup.
// Output: Vitest test configuration.

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import tsconfig from './tsconfig.base.json';
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: Object.entries(tsconfig.compilerOptions.paths)
            .sort(([a], [b]) => b.length - a.length)
            .map(([find, [replacement]]) => ({
                find,
                replacement: fileURLToPath(new URL(replacement!, import.meta.url)),
            })),
    },
    test: {
        environment: 'jsdom',
        include: [
            'workspace/tests/**/*.vitest.ts',
            'workspace/tests/**/*.vitest.tsx',
            'workspace/**/*.test.tsx',
            'framework/**/*.test.tsx',
        ],
        setupFiles: ['./workspace/tests/setup.ts'],
    },
});
