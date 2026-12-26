import { Protected } from '@/components/Protected';
import { HouseRulesView } from '@/views/HouseRulesView';

export default function RenterHouseRulesPage() {
  return (
    <Protected tenantOnly>
      <HouseRulesView />
    </Protected>
  );
}
