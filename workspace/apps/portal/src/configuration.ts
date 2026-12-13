// Input: Arguments accepted by the workspace application/page configuration resolvers.
// Flow: Delegate to the corresponding resolver while measuring the server stage.
// Output: Resolved application or page configuration without changing its contents.

import 'server-only';
import {
    resolveApplicationConfiguration as application,
    resolvePageConfiguration as page,
} from '@company/platform-context';
import { measureServerStageSync } from '@framework/request-pipeline';
export function resolveApplicationConfiguration(...args: Parameters<typeof application>) {
    return measureServerStageSync('configuration-workflow', () => application(...args));
}
export function resolvePageConfiguration(...args: Parameters<typeof page>) {
    return measureServerStageSync('configuration-page', () => page(...args));
}
