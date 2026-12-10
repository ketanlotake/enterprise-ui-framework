import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    "parentId": "delta",
    "brand": {
        "name": "Delta Branch 20"
    },
    "products": {
        "health": {
            "coverageOptions": [
                "premium"
            ],
            "employerRequired": true,
            "title": "Delta 20 health application"
        }
    }
} as const satisfies TenantDefinition;
