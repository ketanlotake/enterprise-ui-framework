import { configuredField } from '#framework/configuration';

/** Common screen actions are data; the UI resolves their registered implementations. */
export const registrationActions = {
    START: { handler: 'initializeRegistration', loading: 'none' },
    NEXT: { handler: 'validateAndContinue', loading: 'button' },
    CLEAR: { handler: 'resetRegistration', loading: 'none' },
} as const;

export const registrationPanelFields = {
    contractor: [
        configuredField('name', { label: 'Full name', required: true, wide: true }),
        configuredField('email', { label: 'Email', required: true, input: 'email' }),
        configuredField('address', { label: 'Address', required: true }),
    ],
    insured: [
        configuredField('insuredPersonName', {
            label: 'Insured person name',
            required: true,
            button: {
                id: 'action.useContractorName',
                label: 'Use contractor name',
                action: 'USE_CONTRACTOR_NAME',
                placement: 'below',
            },
        }),
    ],
    agent: [configuredField('agentCode', { label: 'Agent code', required: true })],
    payment: [
        configuredField('payment', {
            label: 'Payment frequency',
            options: [
                ['monthly', 'Monthly'],
                ['annual', 'Annual'],
            ],
        }),
    ],
} as const;
