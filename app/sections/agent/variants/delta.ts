import { defineSectionVariant } from '../../contract.ts';
/** Delta and its sub-tenants call the agent an advisor on every screen with the agent section. */
export default defineSectionVariant('agent', {
    fields: { agentCode: { label: 'Advisor code' } },
});
