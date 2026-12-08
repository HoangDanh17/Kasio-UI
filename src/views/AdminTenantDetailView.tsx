'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { api, messageOf } from '@/api/client';
import type { PlatformTenantDetail } from '@/api/types';
import {
  Badge,
  EmptyState,
  ErrorNote,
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
import { formatDate, formatWardProvince } from '@/lib/format';
import { PROPERTY_STATUS, TENANT_STATUS } from '@/lib/status';

export function AdminTenantDetailView({ tenantId }: { tenantId: string }) {
  const [tenant, setTenant] = useState<PlatformTenantDetail | null>(null);
  const [error, setError] = useState<unknown>(null);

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
            className={buttonVariants({
              variant: 'secondary',
              className: 'h-9 px-3.5 text-[13px] font-semibold',
            })}
            href="/admin/tenants"
          >
            Danh sách nhà trọ
          </Link>
        }
      />

      <Section title="Thông tin chung">
        <dl className="grid gap-3.5 sm:grid-cols-2">
          {[
            { label: 'Chủ nhà trọ', value: tenant.ownerName ?? 'Chưa gắn chủ' },
            { label: 'Email chủ trọ', value: tenant.ownerEmail ?? '—' },
            {
              label: 'Trạng thái',
              value: (
                <Badge tone={TENANT_STATUS[tenant.status].tone}>
                  {TENANT_STATUS[tenant.status].label}
                </Badge>
              ),
            },
            { label: 'Số cơ sở', value: String(tenant.properties.length) },
            { label: 'Tổng số phòng', value: String(totalRooms) },
            { label: 'Phòng đang thuê', value: String(occupiedRooms) },
          ].map((row) => (
            <div key={row.label} className="border-line rounded-lg border px-3.5 py-3">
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
                        <span className="block">{property.address}</span>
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
                    <span className="block font-semibold break-words">{property.address}</span>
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
