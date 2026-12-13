import 'server-only';
import type { ApplicationInput } from '@company/data-access';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { CompletionEntry } from '@workspace/screen-completion';

export function composeCompletion(
    _screen: ActiveScreenConfiguration,
    _payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    if (!receiptId) throw Error('Committed receipt required');
    return { entry: <CompletionEntry /> };
}
