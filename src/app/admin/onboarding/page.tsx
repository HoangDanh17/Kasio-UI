import { Protected } from '@/components/Protected';
import { AdminOnboardingView } from '@/views/AdminOnboardingView';

export default function AdminOnboardingPage() {
  return (
    <Protected code="platform.property.manage">
      <AdminOnboardingView />
    </Protected>
  );
}
