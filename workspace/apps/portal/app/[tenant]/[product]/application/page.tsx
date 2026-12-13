import { requirePermission } from '../../../../src/access/context';
import { resolveApplicationEntry } from '../../../../src/composition/configuration';
import { ApplicationComposition } from '../../../../src/composition/application-composition';
import { WorkspacePage } from '../../../../src/composition/workspace-page';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ApiError } from '@company/data-access';
import { resumeApplicationServer } from '@company/data-access/server';
import { toBrowserContext } from '@workspace/scope';
export default async function Page({
    params,
    searchParams,
}: {
    searchParams: Promise<{ workflow?: string | string[] }>;
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const authorized = await requirePermission(tenant, product, 'application:create');
    const { workflow } = await searchParams;
    let resume;
    if (workflow !== undefined) {
        const id = z.uuid().safeParse(workflow);
        if (!id.success) notFound();
        try {
            resume = await resumeApplicationServer(authorized, id.data);
        } catch (error) {
            if (error instanceof ApiError && [403, 404].includes(error.status)) notFound();
            throw error;
        }
        if (resume.workflowId !== id.data) throw Error('Checkpoint identity mismatch');
    }
    const configuration = resolveApplicationEntry(authorized, resume?.screenId);
    const ctx = toBrowserContext(authorized);
    return (
        <WorkspacePage ctx={ctx} brand={configuration.policy.brand}>
            <ApplicationComposition ctx={ctx} configuration={configuration} resume={resume} />
        </WorkspacePage>
    );
}
