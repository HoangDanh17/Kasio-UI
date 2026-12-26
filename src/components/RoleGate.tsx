'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/ui';

/** Chặn truy cập trực tiếp vào khu vực của vai trò khác. */
export function RoleGate({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const wrongRole = Boolean(user && !roles.includes(user.roleName));

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
      return;
    }

    if (status === 'authenticated' && user && wrongRole) {
      router.replace(homePathFor(user));
    }
  }, [status, router, user, wrongRole]);

  if (status === 'loading' || wrongRole) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loading label={wrongRole ? 'Đang chuyển về trang phù hợp…' : 'Đang kiểm tra quyền truy cập…'} />
      </div>
    );
  }

  if (status === 'anonymous' || !user) return null;

  return <>{children}</>;
}
