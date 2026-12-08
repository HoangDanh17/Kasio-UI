import { Protected } from '@/components/Protected';
import { LeaseTemplatesView } from '@/views/LeaseTemplatesView';

export default function AdminLeaseTemplatesPage() {
  return (
    <Protected code="platform.lease.template.manage">
      <LeaseTemplatesView
        endpoint="/api/platform/lease-templates"
        scope="System"
        title="Mẫu hợp đồng hệ thống"
        description="Bộ điều khoản mẫu dùng chung cho mọi nhà trọ. Chủ trọ có thể dùng mẫu này hoặc tạo mẫu riêng."
      />
    </Protected>
  );
}
