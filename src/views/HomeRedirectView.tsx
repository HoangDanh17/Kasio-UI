'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { Loading } from '@/components/ui';

export function HomeRedirectView() {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace('/login');
      return;
    }

    if (status === 'authenticated') {
      router.replace(homePathFor(user));
    }
  }, [status, user, router]);

  return (
    <div className="grid min-h-dvh place-items-center">
      <Loading label="Đang mở…" />
    </div>
  );
}
