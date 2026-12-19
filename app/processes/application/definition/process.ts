import type {
    ProcessDefinition,
    ProcessStep,
    ProcessVariant as SharedProcessVariant,
} from '#framework/configuration/index.ts';
import { SCREEN_IDS, type ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

/**
 * The application process as data (ADR-042). Each stage has business meaning in the workflow
 * (registration validates, confirmation submits, completion holds the receipt); the screen that
 * renders a stage is data. The backend receives the same steps through the generated properties.
 * The shared process manager sees it only through its registration (ADR-048).
 */
export const APPLICATION_STAGES = ['registration', 'confirmation', 'completion'] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];
export type ApplicationProcess = ProcessDefinition<
    'application',
    ApplicationStage,
    ApplicationScreenId
>;
/** One variant file: `definition/variants/<scope>.ts`. The file name is the scope. */
export type ProcessVariant = SharedProcessVariant<'application', ApplicationScreenId>;

export const applicationProcess: ApplicationProcess = Object.freeze({
    id: 'application',
    steps: Object.freeze([
        {
            stage: 'registration',
            screen: SCREEN_IDS.registration,
            label: 'Information Registration',
        },
        { stage: 'confirmation', screen: SCREEN_IDS.confirmation, label: 'Confirmation' },
        { stage: 'completion', screen: SCREEN_IDS.completion, label: 'Completion' },
    ] as const satisfies readonly ProcessStep<ApplicationStage, ApplicationScreenId>[]),
});
