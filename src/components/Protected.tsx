'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/auth/AuthProvider';
import { AppShell } from '@/components/AppShell';
import { Loading, NoAccess } from '@/components/ui';

type ProtectedProps = {
  children: ReactNode;
  code?: string;
  tenantOnly?: boolean;
};

export function Protected({ children, code, tenantOnly }: ProtectedProps) {
  const { status, user, has } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loading label="Đang kiểm tra phiên đăng nhập…" />
      </div>
    );
  }

  if (status === 'anonymous') {
    return null;
  }

  const allowed = (!tenantOnly || Boolean(user?.tenantId)) && (!code || has(code));

  return <AppShell>{allowed ? children : <NoAccess />}</AppShell>;
}
