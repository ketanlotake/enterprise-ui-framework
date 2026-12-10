export const SCREEN_IDS = Object.freeze({ registration:'A101', confirmation:'A102', completion:'A103', dashboard:'A104', customers:'A105' } as const);
export const SCREEN_CATALOGUE = Object.freeze([
    {id:SCREEN_IDS.registration, name:'Information Registration', folder:'A101-information-registration'},
    {id:SCREEN_IDS.confirmation, name:'Confirmation', folder:'A102-confirmation'},
    {id:SCREEN_IDS.completion, name:'Completion', folder:'A103-completion'},
    {id:SCREEN_IDS.dashboard, name:'Dashboard', folder:'A104-dashboard'},
    {id:SCREEN_IDS.customers, name:'Customer Search', folder:'A105-customer-search'},
] as const);
