import type { ConditionalPresentationSpec } from '#framework/configuration/index.ts';
import type { CustomerPresentationFacts } from './composition';

/** Both local search input and the validated customer response drive presentation. */
export const customerSearchPresentation = {
    ids: ['field.filter', 'action.clearFilter'],
    optionalVisibility: ['action.clearFilter'],
    rules: [
        {
            when: ({ backend }) => backend.status !== 'error' && backend.count === 0,
            components: {
                'field.filter': {
                    description: 'No customers are currently available. Refresh to check again.',
                    disabled: true,
                },
            },
        },
        {
            tenantId: 'delta-12',
            productId: 'life',
            when: ({ backend }) => backend.status !== 'error' && backend.count === 0,
            components: {
                'field.filter': {
                    description:
                        'No policyholders are currently available. Refresh to check again.',
                },
            },
        },
    ],
    guards: [
        {
            when: ({ form, backend }) =>
                !form.filter.trim() || backend.status !== 'success' || !backend.count,
            components: { 'action.clearFilter': { visible: false } },
        },
    ],
} as const satisfies ConditionalPresentationSpec<CustomerPresentationFacts>;
