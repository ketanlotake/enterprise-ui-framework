/** Generated from file names by pnpm compile:config. Do not edit. See ADR-041. */
import type { JourneyVariant } from './journey.ts';
type Loaders<T> = Readonly<Record<string, Readonly<Record<string, () => Promise<{ default: T }>>>>>;
export const journeyVariantLoaders = { application: {} } as const satisfies Loaders<JourneyVariant>;
