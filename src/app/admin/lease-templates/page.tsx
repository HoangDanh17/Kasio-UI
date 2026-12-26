import { Protected } from '@/components/Protected';
import { LeaseTemplatesView } from '@/views/LeaseTemplatesView';

export default function AdminLeaseTemplatesPage() {
  return (
    <Protected code="platform.lease.template.manage">
      <LeaseTemplatesView
        endpoint="/api/platform/lease-templates"
        scope="System"
        title="Mẫu hợp đồng hệ thống"
        description="Mẫu hợp đồng do Admin tạo sẵn và áp dụng cho toàn hệ thống. Chủ trọ chỉ chọn mẫu khi lập hợp đồng, không tự tạo mẫu."
      />
    </Protected>
  );
}
