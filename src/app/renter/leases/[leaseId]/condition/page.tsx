import { Protected } from '@/components/Protected';
import { ConditionReportView } from '@/views/ConditionReportView';

export default async function RenterConditionReportPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId } = await params;

  return (
    <Protected tenantOnly>
      <ConditionReportView leaseId={leaseId} viewer="renter" />
    </Protected>
  );
}
