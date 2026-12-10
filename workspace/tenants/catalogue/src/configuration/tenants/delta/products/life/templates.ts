import type { TemplateSettings } from '../../../../contracts.ts';
export default {
    "A101": {
        "sectionOrder": [
            "section.productFields",
            "section.contractor",
            "section.insured",
            "section.agent",
            "section.payment"
        ]
    }
} as const satisfies TemplateSettings;
