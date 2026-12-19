/** Generated from file names by pnpm compile:config. Do not edit. See ADR-041. */
import type { ScreenOverrideModule } from './contracts.ts';
type Loaders<T> = Readonly<Record<string, Readonly<Record<string, () => Promise<{ default: T }>>>>>;
export const screenOverrideLoaders = {
    A101: {
        delta: () => import('../application/A101-information-registration/overrides/delta.ts'),
        'delta-12.life': () =>
            import('../application/A101-information-registration/overrides/delta-12.life.ts'),
        'delta-20.health': () =>
            import('../application/A101-information-registration/overrides/delta-20.health.ts'),
        'delta.life': () =>
            import('../application/A101-information-registration/overrides/delta.life.ts'),
        life: () => import('../application/A101-information-registration/overrides/life.ts'),
    },
    A102: {
        delta: () => import('../application/A102-confirmation/overrides/delta.ts'),
        'delta-12.life': () =>
            import('../application/A102-confirmation/overrides/delta-12.life.ts'),
        life: () => import('../application/A102-confirmation/overrides/life.ts'),
    },
    A103: { 'delta-12': () => import('../application/A103-completion/overrides/delta-12.ts') },
    A104: { delta: () => import('../home/A104-dashboard/overrides/delta.ts') },
    A105: {
        delta: () => import('../customer/A105-customer-search/overrides/delta.ts'),
        'delta-12.life': () =>
            import('../customer/A105-customer-search/overrides/delta-12.life.ts'),
    },
} as const satisfies Loaders<ScreenOverrideModule>;
