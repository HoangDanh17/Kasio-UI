import { Protected } from '@/components/Protected';
import { OwnerLeasesView } from '@/views/OwnerLeasesView';

export default function OwnerLeasesPage() {
  return (
    <Protected code="lease.read" tenantOnly>
      <OwnerLeasesView />
    </Protected>
  );
}
