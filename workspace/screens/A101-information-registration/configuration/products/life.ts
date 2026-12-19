export default [
    {
        productId: 'life',
        template: { showProgress: true },
        components: {
            'field.lifeDesign.course': { component: 'radio' },
            'field.lifeDesign.currency': { component: 'radio' },
            'field.lifeDesign.guaranteePeriod': { component: 'radio' },
            'field.lifeDesign.rider': { component: 'radio' },
            'field.lifeDesign.premiumMethod': { component: 'radio' },
            'field.lifeDesign.receiptCurrency': { component: 'radio' },
            'section.productDesign': { label: 'Product Design' },
            'section.premium': { columns: 2 },
            'section.payout': { columns: 2 },
        },
    },
] as const;
