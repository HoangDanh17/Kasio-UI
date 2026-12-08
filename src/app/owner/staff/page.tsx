import { Protected } from '@/components/Protected';
import { OwnerStaffView } from '@/views/OwnerStaffView';

export default function OwnerStaffPage() {
  return (
    <Protected code="user.read" tenantOnly>
      <OwnerStaffView />
    </Protected>
  );
}
