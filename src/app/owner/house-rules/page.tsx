import { Protected } from '@/components/Protected';
import { HouseRulesView } from '@/views/HouseRulesView';

export default function OwnerHouseRulesPage() {
  return (
    <Protected tenantOnly>
      <HouseRulesView />
    </Protected>
  );
}
