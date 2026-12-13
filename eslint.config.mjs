// Input: ESLint presets, project source globs and framework/workspace rules.
// Flow: Compose the flat lint configuration and ignore patterns.
// Output: ESLint configuration for repository source.

import nx from '@nx/eslint-plugin';
import nextVitals from 'eslint-config-next/core-web-vitals';
const scope = (sourceTag, allowed) => ({ sourceTag, onlyDependOnLibsWithTags: allowed });
export default [
    {
        ignores: [
            '**/.next/**',
            '**/node_modules/**',
            '**/generated/**',
            '**/target/**',
            '**/.nx/**',
            '**/storybook-static/**',
        ],
    },
    ...nx.configs['flat/base'],
    ...nx.configs['flat/typescript'],
    ...nx.configs['flat/javascript'],
    ...nextVitals,
    {
        files: ['**/*.ts', '**/*.tsx'],
        rules: {
            '@nx/enforce-module-boundaries': [
                'error',
                {
                    enforceBuildableLibDependency: false,
                    depConstraints: [
                        scope('owner:platform', ['owner:platform']),
                        scope('owner:development', ['owner:platform', 'owner:development']),
                        scope('scope:app', [
                            'scope:app',
                            'scope:platform',
                            'scope:shared',
                            'scope:domain',
                            'scope:product',
                            'scope:tenant',
                        ]),
                        scope('scope:platform', ['scope:platform', 'scope:shared']),
                        scope('scope:shared', ['scope:shared', 'scope:platform']),
                        scope('scope:domain', ['scope:domain', 'scope:shared', 'scope:platform']),
                        scope('scope:product', ['scope:domain', 'scope:shared', 'scope:platform']),
                        scope('scope:tenant', [
                            'scope:tenant',
                            'scope:domain',
                            'scope:shared',
                            'scope:platform',
                        ]),
                        scope('type:foundation', ['type:foundation']),
                        scope('type:data', ['type:data', 'type:foundation']),
                        scope('type:ui', ['type:ui', 'type:foundation']),
                        scope('type:engine', ['type:engine', 'type:ui', 'type:foundation']),
                        scope('type:shell', ['type:shell', 'type:foundation', 'type:ui']),
                        scope('type:feature', [
                            'type:feature',
                            'type:engine',
                            'type:ui',
                            'type:foundation',
                            'type:data',
                        ]),
                        scope('type:product', [
                            'type:product',
                            'type:feature',
                            'type:engine',
                            'type:ui',
                            'type:foundation',
                            'type:data',
                        ]),
                        scope('type:extension', [
                            'type:extension',
                            'type:feature',
                            'type:engine',
                            'type:ui',
                            'type:foundation',
                            'type:data',
                        ]),
                    ],
                },
            ],
            '@typescript-eslint/no-explicit-any': 'error',
        },
    },
    {
        files: ['workspace/apps/portal/**/*.{ts,tsx}'],
        settings: { next: { rootDir: 'workspace/apps/portal' } },
    },
];
