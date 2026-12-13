import { SCREEN_IDS } from '#workspace/screen-identities';
import type { ApplicationVariant, ApplicationPanel } from './model';
import type { SectionIcon } from '@company/screen-templates';

export type Panel = ApplicationPanel;
export const panelTitles: Record<Panel, { title: string; icon: SectionIcon }> = {
    contractor: { title: 'Contractor Information', icon: 'person' },
    insured: { title: 'Insured Person Information', icon: 'people' },
    agent: { title: 'Agent Information', icon: 'agent' },
    payment: { title: 'Payment Information', icon: 'payment' },
};
const panelIds = Object.keys(panelTitles) as Panel[];
export const initialPanels = (variant?: ApplicationVariant): Record<Panel, boolean> => {
    const base: Record<Panel, boolean> = {
        contractor: true,
        insured: false,
        agent: false,
        payment: false,
    };
    for (const key of panelIds) {
        const expanded =
            variant?.configuration?.[SCREEN_IDS.registration + '.section.' + key]?.expanded;
        if (expanded !== undefined) base[key] = expanded;
    }
    return base;
};
