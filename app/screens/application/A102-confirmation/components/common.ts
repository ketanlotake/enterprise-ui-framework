import { freezeDefinition } from '#framework/configuration/index.ts';
import type { partySections, partyFields } from '../../../shared/common/application.ts';

/** Read-only section children for all confirmation scopes. */
export const confirmationCommonComponents = freezeDefinition({
    contractor: {
        id: 'section.contractor',
        renderer: 'contractor',
        children: [
            { label: 'Full name', field: 'name' },
            { label: 'Email address', field: 'email' },
            { label: 'Address', field: 'address' },
        ],
    },
    insured: {
        id: 'section.insured',
        renderer: 'insured',
        children: [{ label: 'Full name', field: 'insuredPersonName' }],
    },
    agent: {
        id: 'section.agent',
        renderer: 'agent',
        children: [{ label: 'Agent code', field: 'agentCode' }],
    },
    payment: {
        id: 'section.payment',
        renderer: 'payment',
        children: [{ label: 'Payment frequency', field: 'payment' }],
    },
} as const satisfies Record<
    (typeof partySections)[number],
    {
        id: string;
        renderer: string;
        children: readonly { label: string; field: (typeof partyFields)[number] }[];
    }
>);
