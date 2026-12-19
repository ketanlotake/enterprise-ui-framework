import { z } from 'zod';
import { isTenant, PRODUCTS } from '#app/configuration/scope.ts';
// Runtime validation complements generated OpenAPI compile-time types.
export const contextSchema = z.object({
    tenantId: z.string().refine(isTenant, 'Unknown tenant'),
    productId: z.enum(PRODUCTS),
    userId: z.string(),
    permissions: z.array(z.enum(['customer:read', 'application:create'])),
    locale: z.enum(['en', 'ja']),
});
export const customerSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export const customersSchema = z.array(customerSchema);
export type Customer = z.infer<typeof customerSchema>;
export * from './application';
export const receiptSchema = z.object({
    id: z.string().refine((id) => id.trim().length > 0, 'Receipt ID required'),
});
export * from './process';
