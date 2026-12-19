/** Generated from file names by pnpm compile:config. Do not edit. See ADR-041. */
import type { ProcessVariant } from './process.ts';
type Loaders<T> = Readonly<Record<string, Readonly<Record<string, () => Promise<{ default: T }>>>>>;
export const processVariantLoaders = { application: {} } as const satisfies Loaders<ProcessVariant>;
