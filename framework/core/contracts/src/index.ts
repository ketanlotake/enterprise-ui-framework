// Input: Shared tenant/product/user context requirements.
// Flow: Declare application-independent workspace context shape; no runtime execution.
// Output: Framework context contract for consumers.

export interface WorkspaceContext {
    readonly tenantId: string;
    readonly productId: string;
    readonly userId: string;
    readonly permissions: readonly string[];
    readonly locale: string;
}
