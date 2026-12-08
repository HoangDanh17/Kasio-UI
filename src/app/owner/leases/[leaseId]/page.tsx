import { Protected } from '@/components/Protected';
import { LeaseDetailView } from '@/views/LeaseDetailView';

export default async function OwnerLeaseDetailPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId } = await params;

  return (
    <Protected code="lease.read" tenantOnly>
      <LeaseDetailView leaseId={leaseId} viewer="owner" />
    </Protected>
  );
}
