import 'server-only';
import {
    resolveApplicationEntry as resolveEntryConfiguration,
    resolvePageConfiguration as resolveScreenConfiguration,
} from '#app/configuration/index.ts';
import { measureServerStage } from '#framework/request-pipeline/index.ts';
export function resolveApplicationEntry(...args: Parameters<typeof resolveEntryConfiguration>) {
    return measureServerStage('configuration-workflow', () => resolveEntryConfiguration(...args));
}
export function resolvePageConfiguration(...args: Parameters<typeof resolveScreenConfiguration>) {
    return measureServerStage('configuration-page', () => resolveScreenConfiguration(...args));
}
