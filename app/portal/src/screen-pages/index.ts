import type { ReactNode } from 'react';
import type { NavigableScreenId } from '#app/screens/catalogue/identities.ts';
import DashboardPage from './dashboard';
import CustomerSearchPage from './customers';
import InsuranceApplicationPage from './application';

export type ScreenPageProps = Readonly<{
    params: Promise<{ tenant: string; product: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;
/**
 * One server renderer per navigable screen (ADR-043). Each renderer keeps its own authorization
 * call (requireContext or requirePermission), so the catch-all route adds no access rule of its
 * own. The Record type makes a missing renderer a type error when a screen gains `navigation`.
 */
export const screenPages: Readonly<
    Record<NavigableScreenId, (props: ScreenPageProps) => Promise<ReactNode>>
> = Object.freeze({
    A104: DashboardPage,
    A105: CustomerSearchPage,
    A101: InsuranceApplicationPage,
});
