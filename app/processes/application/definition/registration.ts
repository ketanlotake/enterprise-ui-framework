import { defineProcess } from '#framework/configuration/index.ts';
import { APPLICATION_SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { applicationProcess, type ProcessVariant } from './process.ts';
import { applicationRules } from './rules.ts';
import { processVariantLoaders } from './variants.generated.ts';

type Loaders = Readonly<Record<string, () => Promise<{ default: ProcessVariant }>>>;

/**
 * Everything the shared process manager needs to know about the application process (ADR-048).
 * The application's own behaviour stays in its business controller, ApplicationWorkflow.
 */
export const applicationRegistration = defineProcess({
    definition: applicationProcess,
    screens: APPLICATION_SCREEN_IDS,
    variants: processVariantLoaders.application as Loaders,
    inputStage: 'registration',
    permission: 'application:create',
    rules: applicationRules,
    // Which stage each action may lead to; the workflow state machine enforces the same.
    moves: {
        'registration.NEXT': ['confirmation'],
        'confirmation.BACK': ['registration', 'completion'],
        'confirmation.SUBMIT': ['completion'],
        'completion.DETAILS': ['confirmation'],
    },
});
