import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    "parentId": "delta",
    "brand": {
        "name": "Delta Branch 12",
        "primary": "#7c3aed"
    },
    "products": {
        "life": {
            "coverageOptions": [
                "20m"
            ],
            "title": "Delta 12 life application"
        }
    }
} as const satisfies TenantDefinition;
