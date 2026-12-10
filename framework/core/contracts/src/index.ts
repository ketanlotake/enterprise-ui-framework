export interface WorkspaceContext {
    readonly tenantId: string;
    readonly productId: string;
    readonly userId: string;
    readonly permissions: readonly string[];
    readonly locale: string;
}
