import 'server-only';
import { resolveApplicationConfiguration as application, resolvePageConfiguration as page, configurationStats } from '@company/platform-context';
import { measureServerStageSync } from '@framework/request-pipeline';
export { configurationStats };
export function resolveApplicationConfiguration(...args:Parameters<typeof application>){return measureServerStageSync('configuration-workflow',()=>application(...args));}
export function resolvePageConfiguration(...args:Parameters<typeof page>){return measureServerStageSync('configuration-page',()=>page(...args));}
