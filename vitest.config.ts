import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import tsconfig from './tsconfig.base.json';
export default defineConfig({
    plugins: [react()],
    resolve: {
        // Two wildcard aliases (#framework/*, #app/*) map the specifier path onto the folder.
        alias: Object.entries(tsconfig.compilerOptions.paths).map(([find, [replacement]]) => ({
            find: new RegExp('^' + find.replace('/*', '/(.*)') + '$'),
            replacement:
                fileURLToPath(new URL(replacement!.replace('/*', '/'), import.meta.url)) + '$1',
        })),
    },
    test: {
        environment: 'jsdom',
        include: [
            'app/tests/**/*.vitest.ts',
            'app/tests/**/*.vitest.tsx',
            'workspace/**/*.test.tsx',
            'framework/**/*.test.tsx',
        ],
        setupFiles: ['./app/tests/setup.ts'],
    },
});
