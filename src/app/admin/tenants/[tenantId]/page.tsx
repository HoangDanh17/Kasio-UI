import { Protected } from '@/components/Protected';
import { AdminTenantDetailView } from '@/views/AdminTenantDetailView';

export default async function AdminTenantDetailPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;

  return (
    <Protected code="platform.property.manage">
      <AdminTenantDetailView tenantId={tenantId} />
    </Protected>
  );
}
