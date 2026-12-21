import { Protected } from '@/components/Protected';
import { AuditLogView } from '@/views/AuditLogView';

export default function AuditPage() {
  return (
    <Protected code="audit.read">
      <AuditLogView />
    </Protected>
  );
}
