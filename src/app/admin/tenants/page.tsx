import { Protected } from '@/components/Protected';
import { AdminTenantsView } from '@/views/AdminTenantsView';

export default function AdminTenantsPage() {
  return (
    <Protected code="platform.property.manage">
      <AdminTenantsView />
    </Protected>
  );
}
