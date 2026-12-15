import 'server-only';
import {
    resolveApplicationEntry as application,
    resolvePageConfiguration as page,
} from '@company/platform-context';
import { measureServerStage } from '@framework/request-pipeline';
export function resolveApplicationEntry(...args: Parameters<typeof application>) {
    return measureServerStage('configuration-workflow', () => application(...args));
}
export function resolvePageConfiguration(...args: Parameters<typeof page>) {
    return measureServerStage('configuration-page', () => page(...args));
}
