/** Workspace-owned identity and workflow registration. No platform or runtime dependencies. */
export const SCREEN_IDS=Object.freeze({registration:'A101',confirmation:'A102',completion:'A103',dashboard:'A104',customers:'A105'} as const);
export const APPLICATION_SCREEN_IDS=Object.freeze([SCREEN_IDS.registration,SCREEN_IDS.confirmation,SCREEN_IDS.completion] as const);
export type ApplicationScreenId=(typeof APPLICATION_SCREEN_IDS)[number];
