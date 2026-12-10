import type { TemplateSettings } from '../contracts.ts';
export default {
    "A101": {
        "templateId": "registration-two-column"
    },
    "A102": {
        "templateId": "confirmation-two-column"
    },
    "A103": {
        "templateId": "completion-centered"
    },
    "A104": {
        "templateId": "dashboard-standard"
    },
    "A105": {
        "templateId": "search-stacked"
    }
} as const satisfies TemplateSettings;
