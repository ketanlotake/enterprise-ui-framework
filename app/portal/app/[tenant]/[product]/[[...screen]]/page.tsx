import { notFound } from 'next/navigation';
import { screenForPath } from '#app/screens/catalogue/identities.ts';
import { screenPages } from '../../../../src/screen-pages';

/** The one tenant/product page route (ADR-043): the URL segment comes from screen metadata. */
export default async function ScreenRoute({
    params,
    searchParams,
}: {
    params: Promise<{ tenant: string; product: string; screen?: string[] }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { tenant, product, screen } = await params;
    const entry = screenForPath(screen);
    if (!entry) notFound();
    return screenPages[entry.screenId]({
        params: Promise.resolve({ tenant, product }),
        searchParams,
    });
}
