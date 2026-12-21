import { Protected } from '@/components/Protected';
import { OwnerViewingRequestsView } from '@/views/OwnerViewingRequestsView';

export default function OwnerViewingRequestsPage() {
  return (
    <Protected code="listing.read" tenantOnly>
      <OwnerViewingRequestsView />
    </Protected>
  );
}
