import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    "parentId": "delta",
    "brand": {
        "name": "Delta Branch 12",
        "primary": "#7c3aed"
    },
    presentation: {
        templates: {
            "A103": {
                "templateId": "completion-wide",
                "maxWidth": 1000
            }
        },
    },
    "products": {
        "life": {
            presentation: {
                templates: {
                    "A101": {
                        "templateId": "registration-tabbed",
                        "sidebarVisible": false,
                        "sectionOrder": [
                            "section.contractor",
                            "section.insured",
                            "section.productFields",
                            "section.payment",
                            "section.agent"
                        ],
                        "stickyActions": true
                    },
                    "A102": {
                        "templateId": "confirmation-tabbed",
                        "sidebarVisible": false,
                        "sectionOrder": [
                            "section.contractor",
                            "section.insured",
                            "section.productDesign",
                            "section.payment",
                            "section.agent"
                        ]
                    }
                },
                components: {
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
                },
            },
            "coverageOptions": [
                "20m"
            ],
            "title": "Delta 12 life application"
        }
    }
} as const satisfies TenantDefinition;
