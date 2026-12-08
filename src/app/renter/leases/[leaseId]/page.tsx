import { Protected } from '@/components/Protected';
import { LeaseDetailView } from '@/views/LeaseDetailView';

export default async function RenterLeaseDetailPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId } = await params;

  return (
    <Protected tenantOnly>
      <LeaseDetailView leaseId={leaseId} viewer="renter" />
    </Protected>
  );
}
