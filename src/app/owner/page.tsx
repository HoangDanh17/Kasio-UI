import { Protected } from '@/components/Protected';
import { OwnerOverviewView } from '@/views/OwnerOverviewView';

export default function OwnerPage() {
  return (
    <Protected code="tenant.settings.read" tenantOnly>
      <OwnerOverviewView />
    </Protected>
  );
}
