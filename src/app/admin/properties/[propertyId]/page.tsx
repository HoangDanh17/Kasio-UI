import { Protected } from '@/components/Protected';
import { AdminPropertyDetailView } from '@/views/AdminPropertyDetailView';

export default async function AdminPropertyDetailPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;

  return (
    <Protected code="platform.property.manage">
      <AdminPropertyDetailView propertyId={propertyId} />
    </Protected>
  );
}
