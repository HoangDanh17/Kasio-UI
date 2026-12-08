import { Protected } from '@/components/Protected';
import { OwnerTicketsView } from '@/views/OwnerTicketsView';

export default function OwnerTicketsPage() {
  return (
    <Protected code="ticket.read" tenantOnly>
      <OwnerTicketsView />
    </Protected>
  );
}
