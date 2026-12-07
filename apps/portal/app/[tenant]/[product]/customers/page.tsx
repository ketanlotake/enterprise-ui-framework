import { requirePermission } from '../../../../src/context';
import { CustomersScreen } from '@company/customer';
export default async function Page({ params }: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { const { tenant, product } = await params; const ctx = await requirePermission(tenant, product, 'customer:read'); return <CustomersScreen ctx={ctx}/>; }
