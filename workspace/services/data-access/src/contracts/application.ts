// Input: Application form fields and product design contract.
// Flow: Declare the Zod application input schema and derive its TypeScript type.
// Output: ApplicationInput contract and reusable validation schema.

import { z } from 'zod';
import { lifeDesignSchema } from './life-design';
export { lifeDesignSchema, type LifeDesign } from './life-design';
/** Explicit API contract composition. Product payloads are registered here, not in HTTP runtime logic. */
export const applicationSchema = z.object({
    name: z.string().trim().min(1).max(100),
    email: z.email().max(254),
    address: z.string().trim().min(1).max(200),
    insuredPersonName: z.string().trim().min(1).max(100),
    agentCode: z.string().trim().min(1).max(100),
    coverage: z.string().min(1),
    employer: z.string().max(100).optional(),
    payment: z.enum(['monthly', 'annual']),
    lifeDesign: lifeDesignSchema.optional(),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;
