import type { TenantDefinition } from '../../contracts.ts';
export default {
    "brand": {
        "name": "Beta Mutual",
        "primary": "#00796b",
        "radius": 12
    },
    "settings": {
        "employerRequired": true,
        "submitLabel": "Send for review"
    },
    "products": {
        "health": {
            "title": "Beta health application"
        }
    }
} as const satisfies TenantDefinition;
