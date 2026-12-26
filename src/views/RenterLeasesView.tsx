'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { EyeIcon, UserPlusIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import { buttonVariants } from '@/components/ui/button';
import type { LeaseResponse, PagedResponse } from '@/api/types';
import {
  Badge,
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  Pager,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatDate, formatDateOnly, formatMoney, shortId } from '@/lib/format';
import { LEASE_STATUS } from '@/lib/status';

export function RenterLeasesView() {
  const [leases, setLeases] = useState<PagedResponse<LeaseResponse> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setLeases(
        await api<PagedResponse<LeaseResponse>>(`/api/leases/me?page=${page}&pageSize=20`),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Hợp đồng của tôi"
        description="Các hợp đồng thuê mà bạn là người đại diện, trên mọi chủ trọ."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      <Section
        title="Danh sách"
        description={leases ? `${leases.totalCount} hợp đồng.` : undefined}
      >
        {loading && !leases ? <Loading label="Đang tải hợp đồng…" /> : null}

        {leases && leases.items.length === 0 ? (
          <EmptyState
            title="Chưa có hợp đồng"
            body="Khi chủ trọ tạo hợp đồng và bạn xác nhận, hợp đồng sẽ xuất hiện ở đây."
          />
        ) : null}

        {leases && leases.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Hợp đồng</TableHead>
                    <TableHead scope="col">Thời hạn</TableHead>
                    <TableHead scope="col">Giá thuê</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col">Cập nhật</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Chi tiết
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leases.items.map((lease) => (
                    <TableRow key={lease.id}>
                      <TableCell>
                        <span className="block font-semibold">
                          {lease.propertyName ?? `Hợp đồng ${shortId(lease.id)}`}
                        </span>
                        <span className="text-ink-muted block text-xs">
                          {lease.roomCode ? `Phòng ${lease.roomCode}` : `Mã ${shortId(lease.id)}`}
                        </span>
                      </TableCell>
                      <TableCell className="text-ink-muted text-[13px] whitespace-nowrap tabular-nums">
                        {formatDateOnly(lease.startDate)} → {formatDateOnly(lease.endDate)}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMoney(lease.rent)}</TableCell>
                      <TableCell>
                        <Badge tone={LEASE_STATUS[lease.status].tone}>
                          {LEASE_STATUS[lease.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDate(lease.updatedAt)}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {lease.status !== 'Terminated' && lease.status !== 'Cancelled' ? (
                            <Link
                              className={buttonVariants({ variant: 'outline', size: 'sm' })}
                              href={`/renter/leases/${lease.id}?occupant=new`}
                            >
                              <UserPlusIcon className="size-3.5" />
                              Thêm người ở cùng
                            </Link>
                          ) : null}
                          <Link
                            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                            href={`/renter/leases/${lease.id}`}
                          >
                            <EyeIcon className="size-3.5" />
                            Xem
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t xl:hidden">
              {leases.items.map((lease) => (
                <li key={lease.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-semibold">
                        {lease.propertyName ?? `Hợp đồng ${shortId(lease.id)}`}
                      </span>
                      <span className="text-ink-muted block text-xs tabular-nums">
                        {lease.roomCode ? `Phòng ${lease.roomCode} · ` : ''}
                        {formatDateOnly(lease.startDate)} → {formatDateOnly(lease.endDate)}
                      </span>
                    </div>
                    <Badge tone={LEASE_STATUS[lease.status].tone}>
                      {LEASE_STATUS[lease.status].label}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted text-xs tabular-nums">
                      {formatMoney(lease.rent)}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {lease.status !== 'Terminated' && lease.status !== 'Cancelled' ? (
                        <Link
                          className={buttonVariants({ variant: 'outline', size: 'sm' })}
                          href={`/renter/leases/${lease.id}?occupant=new`}
                        >
                          <UserPlusIcon className="size-3.5" />
                          Thêm người ở cùng
                        </Link>
                      ) : null}
                      <Link
                        className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                        href={`/renter/leases/${lease.id}`}
                      >
                        <EyeIcon className="size-3.5" />
                        Xem
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <Pager
              page={leases.page}
              totalPages={leases.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>
    </>
  );
}
