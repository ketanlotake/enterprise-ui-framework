export interface WorkspaceContext {
    readonly tenantId: string;
    readonly productId: string;
    readonly userId: string;
    readonly permissions: readonly string[];
    readonly locale: string;
}

/** Serializable visual tokens; business rules and component behavior are separate. */
export interface Brand {
    name: string;
    primary: string;
    radius: number;
    secondary?: string;
    background?: string;
    surface?: string;
    text?: string;
    mutedText?: string;
    border?: string;
    fontFamily?: string;
    buttonMinHeight?: number;
    buttonWeight?: number;
}

/** Transient browser notification only; no identity, credentials or business payload. */
export const SESSION_EXPIRED_EVENT = 'enterprise-ui:session-expired';
