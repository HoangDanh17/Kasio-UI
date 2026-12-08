import { Protected } from '@/components/Protected';
import { StaffPermissionsView } from '@/views/StaffPermissionsView';

export default async function StaffPermissionsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  return (
    <Protected code="user.read" tenantOnly>
      <StaffPermissionsView userId={userId} />
    </Protected>
  );
}
