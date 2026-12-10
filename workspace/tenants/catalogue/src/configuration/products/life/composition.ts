import type { CompositionSettings } from '../../composition-contracts.ts';
export default {
    A101:[
        {kind:'add',id:'section.productFields',renderer:'life.productFields',after:'section.payment'},
        {kind:'add',id:'coverage',renderer:'coverage.life',after:'section.productFields'}
    ],
    A102:[{kind:'add',id:'section.productDesign',renderer:'life.productDesign',after:'section.payment'}]
} as const satisfies CompositionSettings;
