// Input: Storybook framework, source globs and TypeScript alias configuration.
// Flow: Declare the story discovery and bundler configuration.
// Output: Storybook configuration object.

import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import tsconfig from '../tsconfig.base.json';
const config: StorybookConfig = {
    stories: ['../framework/**/*.stories.tsx', '../workspace/**/*.stories.tsx'],
    framework: '@storybook/react-vite',
    viteFinal: async (config) =>
        mergeConfig(config, {
            resolve: {
                alias: Object.entries(tsconfig.compilerOptions.paths)
                    .sort(([a], [b]) => b.length - a.length)
                    .map(([find, [replacement]]) => ({
                        find,
                        replacement: fileURLToPath(new URL('../' + replacement, import.meta.url)),
                    })),
            },
        }),
};
export default config;
