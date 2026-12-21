import { Suspense } from 'react';
import { Loading } from '@/components/ui';
import { SetPasswordView } from '@/views/SetPasswordView';

export default function SetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center">
          <Loading label="Đang mở liên kết tạo mật khẩu…" />
        </div>
      }
    >
      <SetPasswordView />
    </Suspense>
  );
}
