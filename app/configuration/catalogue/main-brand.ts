import type { Brand } from '#framework/contracts/index.ts';

/** Company-owned default tokens. Tenant definitions override only what differs. */
export const mainBrand = Object.freeze({
    name: 'Insurance.',
    primary: '#2453a6',
    secondary: '#475569',
    background: '#f6f7fa',
    surface: '#ffffff',
    text: '#172033',
    mutedText: '#526074',
    border: '#e5e9f0',
    radius: 8,
    fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif',
    buttonMinHeight: 44,
    buttonWeight: 600,
} satisfies Brand);
