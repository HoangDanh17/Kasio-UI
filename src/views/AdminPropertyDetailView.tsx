'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, messageOf } from '@/api/client';
import type { PlatformPropertyOverview } from '@/api/types';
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
import { formatDate, formatMoney, formatNumber, formatWardProvince } from '@/lib/format';
import { PROPERTY_STATUS, ROOM_STATUS, TENANT_STATUS } from '@/lib/status';

export function AdminPropertyDetailView({ propertyId }: { propertyId: string }) {
  const [property, setProperty] = useState<PlatformPropertyOverview | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);

    try {
      setProperty(await api<PlatformPropertyOverview>(`/api/platform/properties/${propertyId}`));
    } catch (loadError) {
      setError(loadError);
    }
  }, [propertyId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!property && !error) {
    return <Loading label="Đang tải thông tin cơ sở…" />;
  }

  if (!property) {
    return <ErrorNote message={messageOf(error)} onRetry={() => void load()} />;
  }

  return (
    <>
      <PageHeader
        title={property.name}
        description={`${property.address} · ${formatWardProvince(property.ward, property.province)} · cập nhật ${formatDate(property.updatedAt)}.`}
        actions={
          <Link
            href={`/admin/tenants/${property.tenantId}`}
            className="border-line-strong bg-surface text-ink hover:bg-surface-alt inline-flex h-9 items-center rounded-lg border px-3.5 text-[13px] font-semibold no-underline"
          >
            Về nhà trọ
          </Link>
        }
      />

      <Section title="Chủ sở hữu và người đại diện">
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="border-line rounded-lg border px-3.5 py-3">
            <p className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
              Chủ sở hữu
            </p>
            {property.owner ? (
              <>
                <p className="mt-1 font-semibold">{property.owner.fullName}</p>
                <p className="text-ink-muted text-[12.5px]">{property.owner.email}</p>
                <p className="text-ink-muted text-[12.5px]">{property.owner.phoneNumber}</p>
              </>
            ) : (
              <p className="text-ink-muted mt-1 text-[12.5px]">Chưa gắn chủ sở hữu.</p>
            )}
          </article>

          <article className="border-line rounded-lg border px-3.5 py-3">
            <p className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
              Người đại diện
            </p>
            {property.representatives.length === 0 ? (
              <p className="text-ink-muted mt-1 text-[12.5px]">
                Chưa có tài khoản quản lý (manager) trong nhà trọ.
              </p>
            ) : (
              <ul className="mt-1.5 grid list-none gap-2 p-0">
                {property.representatives.map((person) => (
                  <li key={person.userId}>
                    <p className="font-semibold">{person.fullName}</p>
                    <p className="text-ink-muted text-[12.5px]">{person.email}</p>
                    <p className="text-ink-muted text-[12.5px]">{person.phoneNumber}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </Section>

      <Section title="Thông tin cơ sở">
        <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              label: 'Nhà trọ',
              value: (
                <Link className="text-brand no-underline" href={`/admin/tenants/${property.tenantId}`}>
                  {property.tenantName}
                </Link>
              ),
            },
            {
              label: 'Trạng thái nhà trọ',
              value: (
                <Badge tone={TENANT_STATUS[property.tenantStatus].tone}>
                  {TENANT_STATUS[property.tenantStatus].label}
                </Badge>
              ),
            },
            {
              label: 'Trạng thái cơ sở',
              value: (
                <Badge tone={PROPERTY_STATUS[property.status].tone}>
                  {PROPERTY_STATUS[property.status].label}
                </Badge>
              ),
            },
            { label: 'Tổng số phòng', value: formatNumber(property.roomCount) },
            { label: 'Phòng đang thuê', value: formatNumber(property.occupiedRoomCount) },
            { label: 'Tiện ích', value: property.amenities.length ? property.amenities.join(', ') : '—' },
          ].map((row) => (
            <div key={row.label} className="border-line rounded-lg border px-3.5 py-3">
              <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                {row.label}
              </dt>
              <dd className="mt-1 break-words font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>

        {property.rules ? (
          <p className="border-line text-ink-muted mt-3 rounded-lg border px-3.5 py-3 text-[13px] whitespace-pre-line">
            <strong className="text-ink">Nội quy:</strong> {property.rules}
          </p>
        ) : null}
        {property.notes ? (
          <p className="border-line text-ink-muted mt-3 rounded-lg border px-3.5 py-3 text-[13px] whitespace-pre-line">
            <strong className="text-ink">Ghi chú:</strong> {property.notes}
          </p>
        ) : null}
      </Section>

      <Section title="Phòng" description={`${property.rooms.length} phòng trong cơ sở.`}>
        {property.rooms.length === 0 ? (
          <EmptyState title="Chưa có phòng" body="Cơ sở này chưa có phòng nào." />
        ) : (
          <>
            <div className="border-line hidden border-t md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col">Diện tích</TableHead>
                    <TableHead scope="col">Giá thuê</TableHead>
                    <TableHead scope="col">Tiền cọc</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {property.rooms.map((room) => (
                    <TableRow key={room.roomId}>
                      <TableCell className="font-semibold">{room.code}</TableCell>
                      <TableCell className="tabular-nums">{formatNumber(room.area)} m²</TableCell>
                      <TableCell className="tabular-nums">{formatMoney(room.rent)}</TableCell>
                      <TableCell className="tabular-nums">{formatMoney(room.deposit)}</TableCell>
                      <TableCell>
                        <Badge tone={ROOM_STATUS[room.status].tone}>
                          {ROOM_STATUS[room.status].label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t md:hidden">
              {property.rooms.map((room) => (
                <li key={room.roomId} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{room.code}</span>
                    <Badge tone={ROOM_STATUS[room.status].tone}>
                      {ROOM_STATUS[room.status].label}
                    </Badge>
                  </div>
                  <span className="text-ink-muted mt-1 block text-[13px] tabular-nums">
                    {formatNumber(room.area)} m² · {formatMoney(room.rent)} · cọc{' '}
                    {formatMoney(room.deposit)}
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
