import { SCREEN_IDS } from '#workspace/screen-ids';
export { SCREEN_IDS };
export const SCREEN_CATALOGUE = Object.freeze([
    {id:SCREEN_IDS.registration, name:'Information Registration', folder:'A101-information-registration'},
    {id:SCREEN_IDS.confirmation, name:'Confirmation', folder:'A102-confirmation'},
    {id:SCREEN_IDS.completion, name:'Completion', folder:'A103-completion'},
    {id:SCREEN_IDS.dashboard, name:'Dashboard', folder:'A104-dashboard'},
    {id:SCREEN_IDS.customers, name:'Customer Search', folder:'A105-customer-search'},
] as const);
