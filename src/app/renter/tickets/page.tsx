import { Protected } from '@/components/Protected';
import { RenterTicketsView } from '@/views/RenterTicketsView';

export default function RenterTicketsPage() {
  return (
    <Protected tenantOnly>
      <RenterTicketsView />
    </Protected>
  );
}
