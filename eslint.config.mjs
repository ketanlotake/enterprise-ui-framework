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
        files: ['framework/**/*.{ts,tsx}', 'workspace/**/*.{ts,tsx}'],
        ignores: ['**/*.test.ts', '**/*.test.tsx', '**/tests/**'],
        rules: {
            'no-restricted-globals': [
                'error',
                { name: 'localStorage', message: 'Use mounted state or backend persistence.' },
                { name: 'sessionStorage', message: 'Use mounted state or backend persistence.' },
            ],
            'no-restricted-properties': [
                'error',
                { property: 'localStorage', message: 'Browser storage is prohibited.' },
                { property: 'sessionStorage', message: 'Browser storage is prohibited.' },
            ],
        },
    },
    {
        files: ['workspace/apps/portal/**/*.{ts,tsx}'],
        settings: { next: { rootDir: 'workspace/apps/portal' } },
    },
];
