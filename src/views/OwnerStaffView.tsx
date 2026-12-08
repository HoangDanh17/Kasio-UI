'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LockKeyholeIcon, LockOpenIcon, ShieldCheckIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { ApiError, api, messageOf } from '@/api/client';
import { buttonVariants } from '@/components/ui/button';
import type { PagedResponse, RoleResponse, UserResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import {
  emptyPerson,
  PersonFields,
  personToPayload,
  type PersonDraft,
} from '@/components/PersonFields';
import {
  Badge,
  Button,
  CloseIcon,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  SimpleSelect,
  PageHeader,
  PlusIcon,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatDate } from '@/lib/format';
import { roleLabel } from '@/lib/roles';

export function OwnerStaffView() {
  const { user: me, has } = useAuth();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<PersonDraft>(emptyPerson);
  const [roleId, setRoleId] = useState('');
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const canCreate = has('user.create');
  const canDelete = has('user.delete');
  const canManageRole = has('staff.manage');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [page, roleList] = await Promise.all([
        api<PagedResponse<UserResponse>>('/api/users?page=1&pageSize=100'),
        api<RoleResponse[]>('/api/roles'),
      ]);

      setUsers(page.items);
      setTotalCount(page.totalCount);
      setRoles(roleList);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const assignableRoles = roles.filter((role) => role.name !== 'admin' && role.name !== 'owner');
  const fields = formError instanceof ApiError ? formError.fields : undefined;

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setActionError(null);

    try {
      await api<UserResponse>('/api/users', {
        method: 'POST',
        body: JSON.stringify({ ...personToPayload(draft), roleId }),
      });

      setShowForm(false);
      setDraft(emptyPerson());
      setRoleId('');
      await load();
    } catch (submitError) {
      setFormError(submitError);
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(id: string) {
    setActionError(null);
    setActionBusyId(id);

    try {
      await api(`/api/users/${id}`, { method: 'DELETE' });
      setConfirmId(null);
      await load();
    } catch (deactivateError) {
      setActionError(deactivateError);
    } finally {
      setActionBusyId(null);
    }
  }

  async function reactivate(id: string) {
    setActionError(null);
    setActionBusyId(id);

    try {
      await api(`/api/users/${id}/activate`, { method: 'POST' });
      await load();
    } catch (activateError) {
      setActionError(activateError);
    } finally {
      setActionBusyId(null);
    }
  }

  async function assignRole(id: string, nextRoleId: string) {
    setActionError(null);
    setRoleBusyId(id);

    try {
      await api(`/api/users/${id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ roleId: nextRoleId }),
      });
      await load();
    } catch (roleError) {
      setActionError(roleError);
      await load();
    } finally {
      setRoleBusyId(null);
    }
  }

  function renderRole(user: UserResponse) {
    const editable =
      canManageRole &&
      assignableRoles.length > 0 &&
      user.isActive &&
      user.roleName !== 'owner' &&
      user.id !== me?.id;

    if (!editable) {
      return <Badge>{roleLabel(user.roleName)}</Badge>;
    }

    return (
      <SimpleSelect
        className="w-40"
        value={user.roleId}
        onValueChange={(value) => void assignRole(user.id, value)}
        ariaLabel={`Vai trò của ${user.fullName}`}
        disabled={roleBusyId === user.id}
        options={assignableRoles.map((role) => ({
          value: role.id,
          label: roleLabel(role.name),
        }))}
      />
    );
  }

  function renderAction(user: UserResponse) {
    if (!canDelete || user.roleName === 'owner' || user.id === me?.id) {
      return <span className="text-ink-muted">—</span>;
    }

    if (!user.isActive) {
      return (
        <button
          type="button"
          disabled={actionBusyId === user.id}
          title="Mở khóa tài khoản"
          onClick={() => void reactivate(user.id)}
          className="border-success/25 bg-success-soft text-success hover:bg-success/15 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
        >
          <LockOpenIcon className="size-3.5" />
          Mở khóa
        </button>
      );
    }

    if (confirmId === user.id) {
      return (
        <span className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={actionBusyId === user.id}
            title="Xác nhận khóa tài khoản"
            aria-label={`Xác nhận khóa ${user.fullName}`}
            className="border-danger/25 bg-danger text-white hover:bg-[#8a2a24] inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-50"
            onClick={() => void deactivate(user.id)}
          >
            <LockKeyholeIcon className="size-3.5" />
            Xác nhận
          </button>
          <button
            type="button"
            title="Hủy"
            aria-label="Hủy khóa"
            className="border-line-strong bg-surface text-ink-soft hover:bg-surface-alt inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
            onClick={() => setConfirmId(null)}
          >
            <XIcon className="size-3.5" />
            Hủy
          </button>
        </span>
      );
    }

    return (
      <button
        type="button"
        title="Khóa tài khoản"
        aria-label={`Khóa tài khoản ${user.fullName}`}
        onClick={() => setConfirmId(user.id)}
        className="border-danger/20 bg-danger-soft text-danger hover:bg-danger/15 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors"
      >
        <LockKeyholeIcon className="size-3.5" />
        Khóa
      </button>
    );
  }

  return (
    <>
      <PageHeader
        title="Nhân sự"
        description="Chỉ tài khoản thuộc nhà trọ của bạn. Tài khoản mới tự động thuộc nhà trọ này."
        actions={
          canCreate ? (
            <Button
              variant={showForm ? 'ghost' : 'primary'}
              icon={showForm ? <CloseIcon /> : <PlusIcon />}
              onClick={() => {
                setShowForm((open) => !open);
                setFormError(null);
              }}
            >
              {showForm ? 'Đóng form' : 'Thêm nhân sự'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {showForm ? (
        <Section title="Nhân sự mới" description="Chọn vai trò thấp hơn chủ trọ.">
          <form className="flex flex-col gap-1" onSubmit={createStaff} noValidate>
            {formError ? (
              <ErrorNote
                message={
                  fields && Object.keys(fields).length > 0
                    ? 'Một số trường chưa hợp lệ. Kiểm tra các ô được đánh dấu.'
                    : messageOf(formError)
                }
              />
            ) : null}

            <PersonFields
              idPrefix="staff"
              draft={draft}
              errors={fields}
              onChange={(patch) => setDraft({ ...draft, ...patch })}
            />

            <Field
              id="staff-role"
              label="Vai trò"
              required
              error={fields?.RoleId?.[0]}
              hint={
                assignableRoles.length === 0
                  ? 'Không có vai trò nào có thể gán. Cần vai trò hệ thống manager hoặc renter.'
                  : undefined
              }
            >
              <SimpleSelect
                id="staff-role"
                value={roleId || null}
                onValueChange={setRoleId}
                placeholder="Chọn vai trò…"
                disabled={assignableRoles.length === 0}
                options={assignableRoles.map((role) => ({
                  value: role.id,
                  label: roleLabel(role.name),
                }))}
              />
            </Field>

            <div className="flex items-center gap-4 pt-1.5">
              <Button type="submit" disabled={busy || !roleId}>
                {busy ? 'Đang tạo…' : 'Tạo tài khoản'}
              </Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section
        title="Danh sách"
        description={loading ? 'Đang tải…' : `${totalCount} tài khoản trong nhà trọ.`}
      >
        {loading ? <Loading /> : null}

        {!loading && users.length === 0 ? (
          <EmptyState title="Chưa có nhân sự" body="Tạo tài khoản đầu tiên cho quản lý cơ sở." />
        ) : null}

        {!loading && users.length > 0 ? (
          <>
          <div className="border-line hidden border-t min-[1160px]:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Nhân sự</TableHead>
                  <TableHead scope="col">Vai trò</TableHead>
                  <TableHead scope="col">Trạng thái</TableHead>
                  <TableHead scope="col">Ngày tạo</TableHead>
                  <TableHead scope="col">Phân quyền</TableHead>
                  <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <span className="block font-semibold">{user.fullName}</span>
                      <span className="text-ink-muted block text-xs">{user.email}</span>
                    </TableCell>
                    <TableCell>{renderRole(user)}</TableCell>
                    <TableCell>
                      {user.isActive ? (
                        <Badge tone="ok">Hoạt động</Badge>
                      ) : (
                        <Badge tone="off">Đã khóa</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-ink-muted tabular-nums">{formatDate(user.createdAt)}</TableCell>
                    <TableCell>
                      <Link
                        title="Xem và chỉnh quyền"
                        aria-label={`Sửa quyền của ${user.fullName}`}
                        className="border-brand/15 bg-brand-soft text-brand hover:bg-brand/15 inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold no-underline"
                        href={`/owner/staff/${user.id}/permissions`}
                      >
                        <ShieldCheckIcon className="size-3.5" />
                        Sửa quyền
                      </Link>
                    </TableCell>
                    <TableCell className="w-px text-right whitespace-nowrap">{renderAction(user)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="border-line divide-line divide-y border-t min-[1160px]:hidden">
            {users.map((user) => (
              <li key={user.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block font-semibold break-words">{user.fullName}</span>
                    <span className="text-ink-muted block text-xs break-all">{user.email}</span>
                  </div>
                  <div className="shrink-0">{renderAction(user)}</div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {renderRole(user)}
                  {user.isActive ? <Badge tone="ok">Hoạt động</Badge> : <Badge tone="off">Đã khóa</Badge>}
                  <span className="text-ink-muted text-xs tabular-nums">{formatDate(user.createdAt)}</span>
                  <Link
                    className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                    href={`/owner/staff/${user.id}/permissions`}
                  >
                    <ShieldCheckIcon className="size-3.5" />
                    Sửa quyền
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          </>
        ) : null}
      </Section>
    </>
  );
}
