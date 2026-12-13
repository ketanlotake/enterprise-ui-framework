import type { ConditionalPresentationSpec, ScreenFacts } from '@framework/configuration';
import type { LifeDesign } from '@company/data-access';

export type LifeDesignFacts = ScreenFacts<
    { currency: LifeDesign['currency'] | undefined },
    Record<string, never>
>;

/** Life-owned A101 UI rules; no calls or form mutation inside predicates. */
export const lifeDesignPresentation = {
    ids: ['field.lifeDesign.crossRate'],
    optionalVisibility: ['field.lifeDesign.crossRate'],
    rules: [
        {
            productId: 'life',
            when: ({ form }) => form.currency !== 'AUD',
            components: { 'field.lifeDesign.crossRate': { visible: false } },
        },
    ],
} as const satisfies ConditionalPresentationSpec<RegistrationDesignFacts>;
