import { Suspense } from 'react';
import { Loading } from '@/components/ui';
import { LeaseConfirmView } from '@/views/LeaseConfirmView';

export default function LeaseConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center">
          <Loading label="Đang mở link xác nhận…" />
        </div>
      }
    >
      <LeaseConfirmView />
    </Suspense>
  );
}
