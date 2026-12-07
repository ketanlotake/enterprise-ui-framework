import type { Brand } from '@company/design-system';
import type { TenantId } from '@company/platform-context';
export const brands: Record<TenantId, Brand> = { alpha: { name: 'Alpha Assurance', primary: '#2453a6', radius: 8 }, beta: { name: 'Beta Mutual', primary: '#00796b', radius: 12 } };
