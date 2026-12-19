import { configuredField, freezeDefinition } from '#framework/configuration/index.ts';

/** Complete common sections, used by every registration scope. */
export const registrationCommonComponents = freezeDefinition({
    contractor: {
        id: 'section.contractor',
        renderer: 'contractor',
        children: [
            configuredField('name', { label: 'Full name', required: true, wide: true }),
            configuredField('email', { label: 'Email', required: true, input: 'email' }),
            configuredField('address', { label: 'Address', required: true }),
        ],
    },
    insured: {
        id: 'section.insured',
        renderer: 'insured',
        children: [
            configuredField('insuredPersonName', {
                label: 'Insured person name',
                required: true,
                button: {
                    id: 'action.useContractorName',
                    label: 'Use contractor name',
                    placement: 'below',
                },
            }),
        ],
    },
    agent: {
        id: 'section.agent',
        renderer: 'agent',
        children: [configuredField('agentCode', { label: 'Agent code', required: true })],
    },
    payment: {
        id: 'section.payment',
        renderer: 'payment',
        children: [
            configuredField('payment', {
                label: 'Payment frequency',
                options: [
                    ['monthly', 'Monthly'],
                    ['annual', 'Annual'],
                ],
            }),
        ],
    },
} as const);
