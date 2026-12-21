'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LockKeyholeIcon, LockOpenIcon, SearchIcon, ShieldCheckIcon, XIcon } from 'lucide-react';
import Link from 'next/link';
import { ApiError, api, messageOf } from '@/api/client';
import { buttonVariants } from '@/components/ui/button';
import type { PagedResponse, PropertyResponse, RoleResponse, UserResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import {
  Badge,
  Button,
  CloseIcon,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  Pager,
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
import { FormError } from '@/components/FormError';
import { formatDate } from '@/lib/format';
import { roleLabel } from '@/lib/roles';
import { notify } from '@/lib/toast';

export function OwnerStaffView() {
  const { user: me, has } = useAuth();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showForm, setShowForm] = useState(false);
  const [inviteFullName, setInviteFullName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [propertyId, setPropertyId] = useState('');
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
      const query = new URLSearchParams({
        page: String(page),
        pageSize: '10',
      });
      if (appliedSearch) query.set('search', appliedSearch);

      const [result, roleList, propertyList] = await Promise.all([
        api<PagedResponse<UserResponse>>(`/api/users?${query.toString()}`),
        api<RoleResponse[]>('/api/roles'),
        api<PropertyResponse[]>('/api/properties'),
      ]);

      setUsers(result.items);
      setTotalCount(result.totalCount);
      setRoles(roleList);
      setProperties(propertyList);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const assignableRoles = roles.filter(
    (role) => role.name !== 'admin' && role.name !== 'owner' && role.name !== 'renter',
  );
  const fields = formError instanceof ApiError ? formError.fields : undefined;

  async function createStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setActionError(null);

    try {
      await api('/api/staff/invitations', {
        method: 'POST',
        body: JSON.stringify({
          fullName: inviteFullName.trim(),
          email: inviteEmail.trim(),
          phoneNumber: invitePhone.trim(),
          propertyId,
        }),
      });

      notify.created('Đã gửi email mời nhân sự', {
        description: `${inviteFullName.trim()} · ${inviteEmail.trim()}`,
      });
      setShowForm(false);
      setInviteFullName('');
      setInviteEmail('');
      setInvitePhone('');
      setPropertyId('');
      await load();
    } catch (submitError) {
      setFormError(submitError);
      notify.error(messageOf(submitError));
    } finally {
      setBusy(false);
    }
  }

  async function deactivate(id: string) {
    setActionError(null);
    setActionBusyId(id);

    try {
      await api(`/api/users/${id}`, { method: 'DELETE' });
      notify.deleted('Đã khóa tài khoản nhân sự');
      setConfirmId(null);
      await load();
    } catch (deactivateError) {
      setActionError(deactivateError);
      notify.error(messageOf(deactivateError));
    } finally {
      setActionBusyId(null);
    }
  }

  async function reactivate(id: string) {
    setActionError(null);
    setActionBusyId(id);

    try {
      await api(`/api/users/${id}/activate`, { method: 'POST' });
      notify.created('Đã mở khóa tài khoản nhân sự');
      await load();
    } catch (activateError) {
      setActionError(activateError);
      notify.error(messageOf(activateError));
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
      notify.updated('Đã đổi vai trò nhân sự');
      await load();
    } catch (roleError) {
      setActionError(roleError);
      notify.error(messageOf(roleError));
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
        description="Quản lý nhân sự thuộc nhà trọ. Lời mời mặc định có vai trò Quản lý; người được mời tự tạo mật khẩu để kích hoạt."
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
              {showForm ? 'Đóng form' : 'Mời nhân sự'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {showForm ? (
        <Section
          title="Mời nhân sự mới"
          description="Nhập thông tin và chọn cơ sở phụ trách. Hệ thống gửi email kèm liên kết để nhân sự tự tạo mật khẩu và chấp nhận lời mời với vai trò Quản lý."
        >
          <form className="flex flex-col gap-1" onSubmit={createStaff} noValidate>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field id="staff-full-name" label="Họ tên" required error={fields?.FullName?.[0]}>
                <Input id="staff-full-name" value={inviteFullName} onChange={(event) => setInviteFullName(event.target.value)} placeholder="Nguyễn Văn B" />
              </Field>
              <Field id="staff-email" label="Email" required error={fields?.Email?.[0]}>
                <Input id="staff-email" type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="staff@example.com" />
              </Field>
              <Field id="staff-phone" label="Số điện thoại" required error={fields?.PhoneNumber?.[0]}>
                <Input id="staff-phone" value={invitePhone} onChange={(event) => setInvitePhone(event.target.value)} placeholder="0912345678" />
              </Field>
              <Field
                id="staff-property"
                label="Cơ sở phụ trách"
                required
                error={fields?.PropertyId?.[0]}
                hint={properties.length === 0 ? 'Chưa có cơ sở trong nhà trọ.' : 'Nhân sự chỉ thao tác dữ liệu thuộc cơ sở này.'}
                className="lg:col-span-2"
              >
                <SimpleSelect
                  id="staff-property"
                  value={propertyId || null}
                  onValueChange={setPropertyId}
                  placeholder="Chọn cơ sở…"
                  disabled={properties.length === 0}
                  options={properties.map((property) => ({
                    value: property.id,
                    label: property.name,
                    description: property.address,
                  }))}
                />
              </Field>
            </div>

            <FormError
              error={formError}
              labels={{
                FullName: 'Họ tên',
                Email: 'Email',
                PhoneNumber: 'Số điện thoại',
                RoleId: 'Vai trò',
                PropertyId: 'Cơ sở phụ trách',
              }}
            />

            <div className="flex items-center gap-4 pt-1.5">
              <Button type="submit" loading={busy} disabled={!propertyId || !inviteFullName.trim() || !inviteEmail.trim() || !invitePhone.trim()}>
                {busy ? 'Đang gửi email…' : 'Gửi lời mời'}
              </Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section
        title="Danh sách"
        description={loading ? 'Đang tải…' : `${totalCount} tài khoản trong nhà trọ.`}
        actions={
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Tìm nhân sự</span>
            <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo tên, email, số điện thoại…"
            />
          </label>
        }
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
                    Hành động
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
                      {canManageRole && user.roleName !== 'owner' && user.id !== me?.id ? (
                        <Link
                          title="Xem và chỉnh quyền"
                          aria-label={`Sửa quyền của ${user.fullName}`}
                          className="border-info/30 bg-info-soft text-info hover:bg-info/15 inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold no-underline"
                          href={`/owner/staff/${user.id}/permissions`}
                        >
                          <ShieldCheckIcon className="size-3.5" />
                          Sửa quyền
                        </Link>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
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
                  {canManageRole && user.roleName !== 'owner' && user.id !== me?.id ? (
                    <Link
                      className="border-info/30 bg-info-soft text-info hover:bg-info/15 inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold no-underline"
                      href={`/owner/staff/${user.id}/permissions`}
                    >
                      <ShieldCheckIcon className="size-3.5" />
                      Sửa quyền
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          </>
        ) : null}

        {totalCount > 0 ? (
          <Pager
            page={page}
            totalPages={Math.max(1, Math.ceil(totalCount / 10))}
            onChange={setPage}
            disabled={loading}
          />
        ) : null}
      </Section>
    </>
  );
}
