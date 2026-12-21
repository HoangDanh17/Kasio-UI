import { Protected } from '@/components/Protected';
import { OwnerListingsView } from '@/views/OwnerListingsView';

export default function OwnerListingsPage() {
  return (
    <Protected code="listing.read" tenantOnly>
      <OwnerListingsView />
    </Protected>
  );
}
