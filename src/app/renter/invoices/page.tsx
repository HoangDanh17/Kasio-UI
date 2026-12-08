import { Protected } from '@/components/Protected';
import { RenterInvoicesView } from '@/views/RenterInvoicesView';

export default function RenterInvoicesPage() {
  return (
    <Protected tenantOnly>
      <RenterInvoicesView />
    </Protected>
  );
}
