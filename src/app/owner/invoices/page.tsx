import { Protected } from '@/components/Protected';
import { OwnerInvoicesView } from '@/views/OwnerInvoicesView';

export default function OwnerInvoicesPage() {
  return (
    <Protected code="invoice.read" tenantOnly>
      <OwnerInvoicesView />
    </Protected>
  );
}
