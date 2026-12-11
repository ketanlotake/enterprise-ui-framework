import type { ProductDefinition } from '../../product-contract.ts';
export default {
    businessRules: {
        "coverageOptions": [
            "standard",
            "premium"
        ]
    }, componentIds:[],
    screens:{
        A101:{
            registry:{coverage:['coverage.health','coverage.health.delta20']},
            requiredSections:[],
            operations:[{kind:'add',id:'coverage',renderer:'coverage.health',after:'section.payment'}]
        },
        A102:{registry:{},requiredSections:[],operations:[]}
    }
} as const satisfies ProductDefinition;
