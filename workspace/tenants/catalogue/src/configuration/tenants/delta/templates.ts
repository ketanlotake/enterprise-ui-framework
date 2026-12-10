import type { TemplateSettings } from '../../contracts.ts';
export default {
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
} as const satisfies TemplateSettings;
