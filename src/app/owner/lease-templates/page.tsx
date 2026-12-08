import { Protected } from '@/components/Protected';
import { LeaseTemplatesView } from '@/views/LeaseTemplatesView';

export default function OwnerLeaseTemplatesPage() {
  return (
    <Protected code="lease.template.manage" tenantOnly>
      <LeaseTemplatesView
        endpoint="/api/lease-templates"
        scope="Tenant"
        title="Mẫu hợp đồng của nhà trọ"
        description="Mẫu riêng cho nhà trọ của bạn. Khi lập hợp đồng, mẫu đang áp dụng được snapshot vào phiên bản hợp đồng."
      />
    </Protected>
  );
}
