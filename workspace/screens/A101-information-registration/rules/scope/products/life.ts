import { defineScreenRules } from '../../../../catalogue/contracts.ts';
import { identity } from '../../../identity.ts';
import { policySummaryFields } from '../../../../shared/products/life/metadata.ts';
import { lifeFormComponents, lifeComponentProperties } from '../../../components/life.ts';
import { lifePresentation } from '../../presentation/life.ts';
import { lifeComponentEvents } from '../../../actions.ts';

export default defineScreenRules(identity.id, [
    {
        when: { productId: 'life' },
        apply: {
            template: { showProgress: true },
            presentation: lifePresentation,
            formComponents: lifeFormComponents,
            events: lifeComponentEvents,
            summaryFields: policySummaryFields,
            components: lifeComponentProperties,
        },
    },
    {
        when: { productId: 'life', tenantGroup: 'delta' },
        apply: {
            template: {
                sectionOrder: [
                    'section.productFields',
                    'section.contractor',
                    'section.insured',
                    'section.agent',
                    'section.payment',
                ],
            },
            components: { 'section.productDesign': { label: 'Life Product Setup' } },
        },
    },
    {
        when: { productId: 'life', tenantId: 'delta-12' },
        apply: {
            template: {
                templateId: 'registration-tabbed',
                sidebarVisible: false,
                sectionOrder: [
                    'section.contractor',
                    'section.insured',
                    'section.productFields',
                    'section.payment',
                    'section.agent',
                ],
                stickyActions: true,
            },
            components: {
                'field.lifeDesign.currency': {
                    label: 'Contract currency',
                    component: 'radio',
                    defaultValue: 'AUD',
                    options: ['USD', 'AUD', 'JPY'],
                },
                'section.productDesign': { label: 'Policy Design' },
            },
        },
    },
]);
