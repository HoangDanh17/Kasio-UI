import { Protected } from '@/components/Protected';
import { AdminListingsView } from '@/views/AdminListingsView';

export default function AdminListingsPage() {
  return (
    <Protected code="platform.listing.moderate">
      <AdminListingsView />
    </Protected>
  );
}
