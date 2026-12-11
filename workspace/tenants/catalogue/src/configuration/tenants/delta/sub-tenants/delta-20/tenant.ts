import type { TenantDefinition } from '../../../../contracts.ts';
export default {
    "parentId": "delta",
    "brand": {
        "name": "Delta Branch 20"
    },
    "products": {
        "health": {
            presentation: {
                composition: {
                    A101:[{kind:'replace',id:'coverage',renderer:'coverage.health.delta20'}]
                },
            },
            "coverageOptions": [
                "premium"
            ],
            "employerRequired": true,
            "title": "Delta 20 health application"
        }
    }
} as const satisfies TenantDefinition;
