import type { ComponentSettings } from '../../../../../../contracts.ts';
export default {
    "A101.field.lifeDesign.currency": {
        "label": "Contract currency",
        "component": "radio",
        "defaultValue": "AUD",
        "options": [
            "USD",
            "AUD",
            "JPY"
        ]
    },
    "A101.section.productDesign": {
        "label": "Policy Design"
    },
    "A102.section.productDesign": {
        "label": "Policy Design Details"
    },
    "A102.row.lifeDesign.currency": {
        "label": "Contract currency"
    },
    "A105.field.filter": {
        "label": "Search policyholders"
    }
} as const satisfies ComponentSettings;
