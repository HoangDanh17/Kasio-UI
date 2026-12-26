'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { api, messageOf } from '@/api/client';
import type { PlatformTenantDetail } from '@/api/types';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  PageHeader,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { Switch } from '@/components/ui/switch';
import { formatDate, formatWardProvince } from '@/lib/format';
import { PROPERTY_STATUS, TENANT_STATUS } from '@/lib/status';
import { notify } from '@/lib/toast';

export function AdminTenantDetailView({ tenantId }: { tenantId: string }) {
  const [tenant, setTenant] = useState<PlatformTenantDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [autoApproveBusy, setAutoApproveBusy] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);

    try {
      setTenant(await api<PlatformTenantDetail>(`/api/platform/tenants/${tenantId}`));
    } catch (loadError) {
      setError(loadError);
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setAutoApprove(autoApprove: boolean) {
    if (!tenant || autoApproveBusy) return;

    setAutoApproveBusy(true);
    setTenant({ ...tenant, autoApprove });

    try {
      await api(`/api/platform/tenants/${tenant.id}/auto-approve`, {
        method: 'PUT',
        body: JSON.stringify({ autoApprove }),
      });
      notify.updated(autoApprove ? 'Đã bật tự duyệt tin đăng' : 'Đã tắt tự duyệt tin đăng', {
        description: tenant.name,
      });
    } catch (updateError) {
      setTenant({ ...tenant, autoApprove: !autoApprove });
      notify.error(messageOf(updateError));
    } finally {
      setAutoApproveBusy(false);
    }
  }

  async function suspendTenant() {
    if (!tenant || !suspendReason.trim()) return;
    setStatusBusy(true);
    try {
      await api(`/api/platform/tenants/${tenant.id}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ reason: suspendReason.trim() }),
      });
      setSuspendReason('');
      notify.updated('Đã tạm khóa nhà trọ');
      await load();
    } catch (statusError) {
      notify.error(messageOf(statusError));
    } finally {
      setStatusBusy(false);
    }
  }

  async function activateTenant() {
    if (!tenant) return;
    setStatusBusy(true);
    try {
      await api(`/api/platform/tenants/${tenant.id}/activate`, { method: 'POST' });
      notify.updated('Đã mở khóa nhà trọ');
      await load();
    } catch (statusError) {
      notify.error(messageOf(statusError));
    } finally {
      setStatusBusy(false);
    }
  }

  if (!tenant && !error) {
    return <Loading label="Đang tải thông tin nhà trọ…" />;
  }

  if (!tenant) {
    return <ErrorNote message={messageOf(error)} onRetry={() => void load()} />;
  }

  const totalRooms = tenant.properties.reduce((sum, property) => sum + property.roomCount, 0);
  const occupiedRooms = tenant.properties.reduce(
    (sum, property) => sum + property.occupiedRoomCount,
    0,
  );

  return (
    <>
      <PageHeader
        title={tenant.name}
        description={`Tạo ngày ${formatDate(tenant.createdAt)} · ${TENANT_STATUS[tenant.status].label}.`}
        actions={
          <Link
            className="border-rail bg-rail inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-[#1a2620]"
            href="/admin/tenants"
          >
            Danh sách nhà trọ
          </Link>
        }
      />

      <Section
        title="Tự duyệt tin đăng"
        description="Khi bật, tin mới của nhà trọ này hiển thị ngay trên marketplace mà không qua hàng chờ duyệt."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Switch
              id="tenant-auto-approve"
              checked={tenant.autoApprove}
              onCheckedChange={(checked) => void setAutoApprove(checked)}
              disabled={autoApproveBusy}
              ariaLabel="Bật tự duyệt tin đăng"
            />
            <label htmlFor="tenant-auto-approve" className="text-[13px] font-medium">
              {tenant.autoApprove ? 'Đang bật tự duyệt' : 'Đang tắt tự duyệt'}
            </label>
          </div>
          <span className="text-ink-muted text-[12px]">
            Admin vẫn có thể gỡ tin bất kỳ lúc nào.
          </span>
        </div>
      </Section>

      <Section
        title="Trạng thái nhà trọ"
        description="Tạm khóa sẽ chặn đăng nhập và vô hiệu hóa phiên của toàn bộ tài khoản thuộc nhà trọ."
      >
        {tenant.status === 'Active' ? (
          <div className="flex flex-col gap-1">
            <Field id="tenant-suspend-reason" label="Lý do tạm khóa" required>
              <Input
                id="tenant-suspend-reason"
                value={suspendReason}
                onChange={(event) => setSuspendReason(event.target.value)}
                placeholder="Ví dụ: vi phạm quy định vận hành…"
                disabled={statusBusy}
              />
            </Field>
            <div className="pt-1.5">
              <Button
                variant="danger"
                loading={statusBusy}
                disabled={!suspendReason.trim()}
                onClick={() => void suspendTenant()}
              >
                {statusBusy ? 'Đang khóa…' : 'Tạm khóa nhà trọ'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-ink-muted text-[13px]">
              Lý do đang khóa: <strong>{tenant.statusReason || 'Chưa ghi lý do'}</strong>
            </p>
            <div>
              <Button loading={statusBusy} onClick={() => void activateTenant()}>
                {statusBusy ? 'Đang mở khóa…' : 'Mở khóa nhà trọ'}
              </Button>
            </div>
          </div>
        )}
      </Section>

      <Section title="Thông tin chung">
        <dl className="grid gap-3.5 sm:grid-cols-2">
          {([
            { label: 'Chủ nhà trọ', value: tenant.ownerName ?? 'Chưa gắn chủ', className: '' },
            { label: 'Email chủ trọ', value: tenant.ownerEmail ?? '—', className: '' },
            {
              label: 'Số điện thoại chủ trọ',
              value: tenant.ownerPhone ? (
                <a className="text-brand no-underline" href={`tel:${tenant.ownerPhone}`}>
                  {tenant.ownerPhone}
                </a>
              ) : (
                '—'
              ),
              className: '',
            },
            {
              label: 'Trạng thái tài khoản chủ trọ',
              value:
                tenant.ownerIsActive == null ? (
                  '—'
                ) : (
                  <Badge tone={tenant.ownerIsActive ? 'ok' : 'danger'}>
                    {tenant.ownerIsActive ? 'Đang hoạt động' : 'Đã khóa'}
                  </Badge>
                ),
              className: '',
            },
            { label: 'Số CCCD chủ trọ', value: tenant.ownerIdNumber ?? '—', className: '' },
            {
              label: 'Địa chỉ liên hệ chủ trọ',
              value: tenant.ownerAddress ?? '—',
              className: 'sm:col-span-2',
            },
            {
              label: 'Trạng thái',
              value: (
                <Badge tone={TENANT_STATUS[tenant.status].tone}>
                  {TENANT_STATUS[tenant.status].label}
                </Badge>
              ),
              className: '',
            },
            { label: 'Số cơ sở', value: String(tenant.properties.length), className: '' },
            { label: 'Tổng số phòng', value: String(totalRooms), className: '' },
            { label: 'Phòng đang thuê', value: String(occupiedRooms), className: '' },
          ]).map((row) => (
            <div
              key={row.label}
              className={`border-line rounded-lg border px-3.5 py-3 ${row.className}`}
            >
              <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                {row.label}
              </dt>
              <dd className="mt-1 break-words font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        title="Cơ sở"
        description={`${tenant.properties.length} cơ sở thuộc nhà trọ này.`}
      >
        {tenant.properties.length === 0 ? (
          <EmptyState title="Chưa có cơ sở" body="Nhà trọ này chưa có cơ sở nào." />
        ) : (
          <>
            <div className="border-line hidden border-t md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Địa chỉ</TableHead>
                    <TableHead scope="col">Khu vực</TableHead>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col">Đang thuê</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenant.properties.map((property) => (
                    <TableRow key={property.id}>
                      <TableCell className="max-w-[320px] font-semibold whitespace-normal">
                        <Link href={`/admin/properties/${property.id}`} className="text-brand block no-underline">{property.address}</Link>
                        {property.name !== tenant.name ? (
                          <span className="text-ink-muted block text-xs font-normal">
                            {property.name}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-ink-muted text-[13px]">
                        {formatWardProvince(property.ward, property.province)}
                      </TableCell>
                      <TableCell className="tabular-nums">{property.roomCount}</TableCell>
                      <TableCell className="tabular-nums">{property.occupiedRoomCount}</TableCell>
                      <TableCell>
                        <Badge tone={PROPERTY_STATUS[property.status].tone}>
                          {PROPERTY_STATUS[property.status].label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t md:hidden">
              {tenant.properties.map((property) => (
                <li key={property.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/properties/${property.id}`} className="text-brand block font-semibold break-words no-underline">{property.address}</Link>
                    <Badge tone={PROPERTY_STATUS[property.status].tone}>
                      {PROPERTY_STATUS[property.status].label}
                    </Badge>
                  </div>
                  <span className="text-ink-muted block text-[13px] break-words">
                    {formatWardProvince(property.ward, property.province)}
                  </span>
                  <span className="text-ink-muted mt-1 block text-xs tabular-nums">
                    {property.roomCount} phòng · {property.occupiedRoomCount} đang thuê
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </>
  );
}
