import type { TemplateSettings } from '../../../../../../contracts.ts';
export default {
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
} as const satisfies TemplateSettings;
