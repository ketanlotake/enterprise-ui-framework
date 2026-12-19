/** Generated from file names by pnpm compile:config. Do not edit. See ADR-041. */
import type { SectionVariant } from './contract.ts';
type Loaders<T> = Readonly<Record<string, Readonly<Record<string, () => Promise<{ default: T }>>>>>;
export const sectionVariantLoaders = {
    agent: { delta: () => import('./agent/variants/delta.ts') },
} as const satisfies Loaders<SectionVariant>;
