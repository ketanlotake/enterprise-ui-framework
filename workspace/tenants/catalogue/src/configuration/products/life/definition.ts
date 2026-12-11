import type { ProductDefinition } from '../../product-contract.ts';
const fields=['referenceDate','course','currency','guaranteePeriod','rider','premiumMethod','accumulationRate','singlePremium','exchangeRate','crossRate','receiptCurrency','installments','desiredPayment'] as const;
export default {
    businessRules: {
        "coverageOptions": [
            "10m",
            "20m"
        ]
    },
    componentIds:[
        'A101.section.productFields','A101.section.productDesign','A101.section.premium','A101.section.payout',
        'A102.section.productDesign','A102.section.productDesign.edit',
        'A101.action.resetDesign','A101.action.ttm','A101.action.crossRate','A101.action.calculatePremium',
        ...fields.map(field=>`A101.field.lifeDesign.${field}` as const),
        ...fields.map(field=>`A102.row.lifeDesign.${field}` as const)
    ],
    presentation: {
        templates: {
            "A101": {
                "showProgress": true
            },
            "A102": {
                "showProgress": true
            }
        },
        components: {
            'A101.field.lifeDesign.course': {component:'radio'},
            'A101.field.lifeDesign.currency': {component:'radio'},
            'A101.field.lifeDesign.guaranteePeriod': {component:'radio'},
            'A101.field.lifeDesign.rider': {component:'radio'},
            'A101.field.lifeDesign.premiumMethod': {component:'radio'},
            'A101.field.lifeDesign.receiptCurrency': {component:'radio'},
            "A101.section.productDesign": {
                "label": "Product Design"
            },
            "A101.section.premium": {
                "columns": 2
            },
            "A101.section.payout": {
                "columns": 2
            }
        }
    },
    screens:{
        A101:{
            registry:{'section.productFields':['life.productFields'],coverage:['coverage.life']},
            requiredSections:['section.productFields'],
            operations:[
                {kind:'add',id:'section.productFields',renderer:'life.productFields',after:'section.payment'},
                {kind:'add',id:'coverage',renderer:'coverage.life',after:'section.productFields'}
            ]
        },
        A102:{
            registry:{'section.productDesign':['life.productDesign']},
            requiredSections:['section.productDesign'],
            operations:[{kind:'add',id:'section.productDesign',renderer:'life.productDesign',after:'section.payment'}]
        }
    }
} as const satisfies ProductDefinition;
