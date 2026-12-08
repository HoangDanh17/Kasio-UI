import { Protected } from '@/components/Protected';
import { RenterLeasesView } from '@/views/RenterLeasesView';

export default function RenterLeasesPage() {
  return (
    <Protected tenantOnly>
      <RenterLeasesView />
    </Protected>
  );
}
