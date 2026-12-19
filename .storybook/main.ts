import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import tsconfig from '../tsconfig.base.json';
const config: StorybookConfig = {
    stories: ['../framework/**/*.stories.tsx', '../app/**/*.stories.tsx'],
    framework: '@storybook/react-vite',
    viteFinal: async (config) =>
        mergeConfig(config, {
            resolve: {
                alias: Object.entries(tsconfig.compilerOptions.paths).map(
                    ([find, [replacement]]) => ({
                        find: new RegExp('^' + find.replace('/*', '/(.*)') + '$'),
                        replacement:
                            fileURLToPath(
                                new URL('../' + replacement!.replace('/*', '/'), import.meta.url),
                            ) + '$1',
                    }),
                ),
            },
        }),
};
export default config;
