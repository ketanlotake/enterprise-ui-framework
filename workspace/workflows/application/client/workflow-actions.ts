import type { Dispatch, SetStateAction } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ApplicationInput } from '@company/data-access';
import type { Panel } from '@workspace/application-sections';

/** Restore the frozen review snapshot and reopen the edited panel when returning to A101. */
export function restoreRegistration({
    snapshot,
    sectionId,
    methods,
    setInvalid,
    setInitialSection,
    setPanels,
}: {
    snapshot: Readonly<ApplicationInput>;
    sectionId?: string;
    methods: UseFormReturn<ApplicationInput>;
    setInvalid: (value: boolean) => void;
    setInitialSection: (value: string | undefined) => void;
    setPanels: Dispatch<SetStateAction<Record<Panel, boolean>>>;
}) {
    methods.reset(structuredClone(snapshot));
    setInvalid(false);
    setInitialSection(sectionId);
    setPanels((old) => {
        const panel = (Object.keys(old) as Panel[]).find((key) => 'section.' + key === sectionId);
        return panel ? { ...old, [panel]: true } : old;
    });
}
