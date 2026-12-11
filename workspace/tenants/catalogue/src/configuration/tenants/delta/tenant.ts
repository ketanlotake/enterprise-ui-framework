import type { TenantDefinition } from '../../contracts.ts';
export default {
    "brand": {
        "name": "Delta Insurance",
        "primary": "#00796b",
        "radius": 10
    },
    "settings": {
        "submitLabel": "Send for review"
    },
    presentation: {
        templates: {
            "A101": {
                "templateId": "registration-single-column",
                "sidebarPosition": "bottom"
            },
            "A102": {
                "templateId": "confirmation-single-column",
                "sidebarPosition": "bottom"
            },
            "A104": {
                "templateId": "dashboard-compact",
                "density": "compact"
            },
            "A105": {
                "templateId": "search-side-filter",
                "sidebarPosition": "left"
            }
        },
        components: {
            "A101.field.agentCode": {
                "label": "Advisor code"
            },
            "A102.row.agentCode": {
                "label": "Advisor code"
            },
            "A102.section.agent": {
                "label": "Advisor Information"
            }
        },
    },
    "products": {
        "life": {
            presentation: {
                templates: {
                    "A101": {
                        "sectionOrder": [
                            "section.productFields",
                            "section.contractor",
                            "section.insured",
                            "section.agent",
                            "section.payment"
                        ]
                    }
                },
                components: {
                    "A101.section.productDesign": {
                        "label": "Life Product Setup"
                    }
                },
            },
            "employerRequired": true
        }
    }
} as const satisfies TenantDefinition;
