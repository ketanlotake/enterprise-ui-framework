/** Shared configurable business sections, reused by registration and review. */
export const partySections = ['contractor', 'insured', 'agent', 'payment'] as const;
export const partyFields = [
    'name',
    'email',
    'address',
    'insuredPersonName',
    'agentCode',
    'payment',
] as const;
export const sectionIds = partySections.map(
    (name) => ('section.' + name) as `section.${typeof name}`,
);
export const partyRegistry = {
    'section.contractor': ['contractor'],
    'section.insured': ['insured'],
    'section.agent': ['agent'],
    'section.payment': ['payment'],
} as const;
export const partyBase = partySections.map((name) => ({ id: 'section.' + name, renderer: name }));
export const requiredSections = [...sectionIds, 'coverage'] as const;

/** Optional top-region components shared by every application screen. */
export const applicationSharedComponents = {
    registry: { 'shared.progress': ['workflow.progress', 'workflow.progress.compact'] },
    base: [{ id: 'shared.progress', renderer: 'workflow.progress' }],
} as const;
