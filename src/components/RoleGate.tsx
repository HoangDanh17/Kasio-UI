'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { Loading, NoAccess } from '@/components/ui';

/** Chặn truy cập trực tiếp vào khu vực của vai trò khác. */
export function RoleGate({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loading label="Đang kiểm tra quyền truy cập…" />
      </div>
    );
  }

  if (status === 'anonymous') return null;

  if (!user || !roles.includes(user.roleName)) {
    return (
      <div className="bg-bg mx-auto mt-24 max-w-[48ch] px-5">
        <NoAccess />
        <button
          type="button"
          className="border-line-strong bg-surface text-ink hover:bg-surface-alt mt-2 cursor-pointer rounded-lg border px-3.5 py-2 text-[13px] font-semibold"
          onClick={() => router.replace(homePathFor(user))}
        >
          Về trang phù hợp với tài khoản
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
