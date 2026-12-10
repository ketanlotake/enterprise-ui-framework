import type { ComponentSettings } from '../../contracts.ts';
export default {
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
} as const satisfies ComponentSettings;
