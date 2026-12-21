import { Protected } from '@/components/Protected';
import { ConditionReportView } from '@/views/ConditionReportView';

export default async function OwnerConditionReportPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId } = await params;

  return (
    <Protected code="condition.read" tenantOnly>
      <ConditionReportView leaseId={leaseId} viewer="owner" />
    </Protected>
  );
}
