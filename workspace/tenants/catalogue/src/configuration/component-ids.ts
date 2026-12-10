/** Stable presentation IDs currently implemented by the workspace adapters. */
function ids<S extends string,P extends string,K extends string>(screen:S,prefix:P,names:readonly K[]):readonly `${S}.${P}.${K}`[]{
    return names.map(name=>`${screen}.${prefix}.${name}` as const);
}
const partyFields=['name','email','address','insuredPersonName','agentCode','payment'] as const;
const lifeFields=['referenceDate','course','currency','guaranteePeriod','rider','premiumMethod','accumulationRate','singlePremium','exchangeRate','crossRate','receiptCurrency','installments','desiredPayment'] as const;
const partySections=['contractor','insured','agent','payment'] as const;
export const componentIds=Object.freeze([
    'A101.screen','A102.screen','A103.screen','A104.screen','A105.screen',
    'A101.layout','A102.layout','A101.card.policy','A102.card.policy','A103.card.policy',
    ...ids('A101','section',[...partySections,'productFields','productDesign','premium','payout']),
    ...ids('A102','section',[...partySections,'productDesign']),
    ...ids('A102','section',['contractor.edit','insured.edit','agent.edit','payment.edit','productDesign.edit']),
    ...ids('A101','field',[...partyFields,'coverage','employer']),
    ...ids('A101','field.lifeDesign',lifeFields),
    ...ids('A102','row',partyFields),
    ...ids('A102','row.lifeDesign',lifeFields),
    ...ids('A101','action',['clear','next','resetDesign','ttm','crossRate','calculatePremium']),
    ...ids('A102','action',['back','submit','editProduct','backToCompletion']),
    'A102.field.confirmed','A103.message.success','A103.action.details','A104.section.workspace',
    'A105.field.filter','A105.column.name','A105.column.email'
] as const);
export type ComponentId=(typeof componentIds)[number];
const registry:ReadonlySet<string>=new Set(componentIds);
export function assertComponentId(id:string):asserts id is ComponentId{
    if(!registry.has(id))throw Error('Unknown component ID: '+id);
}
