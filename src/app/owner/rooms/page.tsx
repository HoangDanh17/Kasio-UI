import { Protected } from '@/components/Protected';
import { OwnerRoomsView } from '@/views/OwnerRoomsView';

export default function OwnerRoomsPage() {
  return (
    <Protected code="room.read" tenantOnly>
      <OwnerRoomsView />
    </Protected>
  );
}
