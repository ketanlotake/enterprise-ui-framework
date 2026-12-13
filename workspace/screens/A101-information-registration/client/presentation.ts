import type { ConditionalPresentationSpec, ScreenFacts } from '@framework/configuration';
import type { LifeDesign } from '@company/data-access';

export type RegistrationDesignFacts = ScreenFacts<
    { currency: LifeDesign['currency'] | undefined },
    Record<string, never>
>;

/** A101 product-specific UI rules; no calls or form mutation inside predicates. */
export const registrationPresentation = {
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
