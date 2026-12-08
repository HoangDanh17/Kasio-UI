'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { api, messageOf } from '@/api/client';
import type { UserResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import {
  Badge,
  ErrorNote,
  Loading,
  PageHeader,
  Section,
} from '@/components/ui';
import { PermissionMatrix } from '@/views/PermissionMatrix';
import { roleLabel } from '@/lib/roles';

export function StaffPermissionsView({ userId }: { userId: string }) {
  const { has } = useAuth();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);

    try {
      setUser(await api<UserResponse>(`/api/users/${userId}`));
    } catch (loadError) {
      setError(loadError);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const canEdit = Boolean(user) && has('staff.manage') && user?.roleName !== 'owner';

  return (
    <>
      <PageHeader
        title={user ? `Quyền của ${user.fullName}` : 'Quyền nhân sự'}
        description={
          user
            ? `${user.email} · ${roleLabel(user.roleName)}. Mặc định theo vai trò; Cho phép/Từ chối chỉ ghi đè cho riêng tài khoản này.`
            : undefined
        }
        actions={
          <Link
            className={buttonVariants({
              variant: 'outline',
              className: 'h-10 px-4 text-[13.5px] font-semibold',
            })}
            href="/owner/staff"
          >
            <ArrowLeftIcon className="size-4" />
            Quay lại
          </Link>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {!user && !error ? <Loading label="Đang tải tài khoản…" /> : null}

      {user ? (
        <Section
          title="Quyền hiệu lực"
          description="Quyền theo vai trò được áp dụng mặc định. Chỉ các quyền được bật mới hiển thị."
          actions={
            <Badge tone={user.isActive ? 'ok' : 'off'}>
              {user.isActive ? 'Hoạt động' : 'Đã khóa'}
            </Badge>
          }
        >
          {canEdit ? null : (
            <p className="text-ink-muted mb-4 text-[13px]">
              Chỉ chủ trọ có quyền quản lý nhân sự; tài khoản xem ở chế độ chỉ đọc.
            </p>
          )}
          <PermissionMatrix
            key={user.id}
            endpoint={`/api/users/${user.id}/permissions`}
            canEdit={canEdit}
            hidePlatform
            restrictOwnerReserved
          />
        </Section>
      ) : null}
    </>
  );
}
