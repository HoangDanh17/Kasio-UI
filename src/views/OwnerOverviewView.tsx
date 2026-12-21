'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { api, messageOf } from '@/api/client';
import type { MonthlyRevenuePoint, TenantOverview, TenantResponse } from '@/api/types';
import {
  AlertIcon,
  Badge,
  BuildingIcon,
  ContractIcon,
  DoorIcon,
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  Section,
} from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { formatDate, formatMoney } from '@/lib/format';
import { TENANT_STATUS } from '@/lib/status';

function StatCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'neutral' | 'ok' | 'warn';
}) {
  return (
    <div
      className={
        tone === 'ok'
          ? 'rounded-xl border border-[#cfe5da] bg-success-soft/35 px-4 py-3.5'
          : tone === 'warn'
            ? 'rounded-xl border border-[#ecd6a9] bg-warn-soft/35 px-4 py-3.5'
            : 'border-line bg-surface rounded-xl border px-4 py-3.5'
      }
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
          {label}
        </span>
        {tone === 'warn' ? <Badge tone="warn">Cần chú ý</Badge> : null}
        {tone === 'ok' ? <Badge tone="ok">Ổn định</Badge> : null}
      </div>
      <p className="mt-2 text-[clamp(20px,2vw,26px)] font-semibold tracking-[-0.02em] tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-ink-muted mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}

function RevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
  const max = Math.max(...data.map((point) => point.revenue), 1);
  const total = data.reduce((sum, point) => sum + point.revenue, 0);
  const current = data.at(-1)?.revenue ?? 0;
  const previous = data.at(-2)?.revenue ?? 0;
  const delta = previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
  let runningTotal = 0;
  const cumulative = data.map((point) => {
    runningTotal += point.revenue;
    return runningTotal;
  });
  const maxCumulative = Math.max(...cumulative, 1);
  const linePoints = cumulative
    .map((value, index) => {
      const x = ((index + 0.5) / data.length) * 100;
      const y = 95 - (value / maxCumulative) * 88;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <div className="border-line bg-surface-alt/55 rounded-xl border p-4">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
            Tổng doanh thu 6 tháng
          </span>
          <p className="mt-1 text-[clamp(22px,2.4vw,30px)] font-semibold tracking-[-0.02em] tabular-nums">
            {formatMoney(total)}
          </p>
        </div>
        <div className="flex items-center gap-2 text-right">
          <span className="text-ink-muted text-xs">Tháng này so với tháng trước</span>
          {current === 0 ? (
            <Badge tone="off">Chưa phát sinh</Badge>
          ) : delta === null ? (
            <Badge tone="ok">Có phát sinh</Badge>
          ) : (
            <Badge tone={delta >= 0 ? 'ok' : 'warn'}>
              {delta >= 0 ? '+' : ''}
              {delta}%
            </Badge>
          )}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-4 text-[11.5px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="bg-brand h-2.5 w-2.5 rounded-sm" />
          Doanh thu tháng
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="bg-info h-0.5 w-5 rounded-full" />
          Doanh thu lũy kế
        </span>
      </div>

      <div
        className="relative h-52"
        role="img"
        aria-label={`Doanh thu 6 tháng: ${data
          .map(
            (point) =>
              `tháng ${point.month} ${formatMoney(point.revenue)}, ${point.paidInvoiceCount}/${point.invoiceCount} hóa đơn đã thu`,
          )
          .join(', ')}`}
      >
        <div className="absolute inset-0 flex items-end gap-2 sm:gap-3">
          {data.map((point, index) => {
            const height = Math.max(2, Math.round((point.revenue / max) * 100));
            const isCurrent = index === data.length - 1;

            return (
              <div
                key={`${point.year}-${point.month}`}
                className="group relative flex h-full flex-1 items-end justify-center"
              >
                <span className="bg-ink pointer-events-none absolute -top-1 z-10 hidden -translate-y-full rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white group-hover:block">
                  {formatMoney(point.revenue)} · {point.paidInvoiceCount}/{point.invoiceCount} HĐ
                </span>
                <div
                  style={{ height: `${height}%` }}
                  className={
                    isCurrent
                      ? 'bg-brand w-full max-w-14 rounded-t-md transition-colors'
                      : 'bg-brand/35 group-hover:bg-brand/60 w-full max-w-14 rounded-t-md transition-colors'
                  }
                />
              </div>
            );
          })}
        </div>

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polyline
            points={linePoints}
            fill="none"
            stroke="var(--color-info)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((point, index) => (
          <span
            key={`${point.year}-${point.month}`}
            className={
              index === data.length - 1
                ? 'text-ink flex-1 text-center text-[11px] font-semibold'
                : 'text-ink-muted flex-1 text-center text-[11px]'
            }
          >
            Thg {point.month}
          </span>
        ))}
      </div>
    </div>
  );
}

export function OwnerOverviewView() {
  const { user } = useAuth();
  const isManager = user?.roleName === 'manager';
  const [tenant, setTenant] = useState<TenantResponse | null>(null);
  const [overview, setOverview] = useState<TenantOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [tenantData, report] = await Promise.all([
        api<TenantResponse>('/api/tenants/me'),
        api<TenantOverview>('/api/reports/overview'),
      ]);

      setTenant(tenantData);
      setOverview(report);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loading label="Đang tổng hợp báo cáo…" />;
  }

  if (error) {
    return <ErrorNote message={messageOf(error)} onRetry={() => void load()} />;
  }

  if (!tenant || !overview) {
    return (
      <EmptyState
        title="Chưa có nhà trọ"
        body="Tài khoản này chưa được gắn vào nhà trọ nào. Liên hệ Kasio để được bàn giao."
      />
    );
  }

  const occupiedRatio =
    overview.totalRooms > 0 ? Math.round((overview.occupiedRooms / overview.totalRooms) * 100) : 0;

  return (
    <>
      <PageHeader
        title={isManager ? 'Tổng quan vận hành' : tenant.name}
        description={
          isManager
            ? `Báo cáo vận hành nhà trọ ${tenant.name} · ${TENANT_STATUS[tenant.status].label}.`
            : `Báo cáo vận hành · Tạo ngày ${formatDate(tenant.createdAt)} · ${TENANT_STATUS[tenant.status].label}.`
        }
      />

      <Section
        title="Tình trạng phòng"
        description={`${overview.totalRooms} phòng · ${occupiedRatio}% đang có người thuê.`}
        actions={
          <Link
            className={buttonVariants({
              variant: 'secondary',
              className: 'h-9 px-3.5 text-[13px] font-semibold',
            })}
            href="/owner/rooms"
          >
            Quản lý phòng
          </Link>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Đang có người thuê"
            value={String(overview.occupiedRooms)}
            hint={`${overview.activeLeases} hợp đồng đang hiệu lực`}
            tone="ok"
          />
          <StatCard
            label="Phòng còn trống"
            value={String(overview.vacantRooms)}
            hint="Bao gồm phòng đã giữ chỗ"
          />
          <StatCard
            label="Phòng bảo trì"
            value={String(overview.maintenanceRooms)}
            hint="Tạm thời không cho thuê"
          />
          {!isManager ? (
            <StatCard
              label="Hợp đồng sắp hết hạn"
              value={String(overview.expiringLeases)}
              hint="Trong 30 ngày tới"
              tone={overview.expiringLeases > 0 ? 'warn' : 'neutral'}
            />
          ) : null}
        </div>

        <div className="border-line bg-surface-alt/60 mt-4 rounded-xl border p-3.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium">Tỷ lệ lấp đầy</span>
            <span className="text-ink-muted tabular-nums">
              {overview.occupiedRooms}/{overview.totalRooms} phòng
            </span>
          </div>
          <div className="bg-line mt-2 h-2 overflow-hidden rounded-full">
            <div
              className="bg-brand h-full rounded-full transition-[width]"
              style={{ width: `${occupiedRatio}%` }}
            />
          </div>
        </div>
      </Section>

      {isManager ? (
        <Section
          title="Việc cần xử lý"
          description="Các hóa đơn chưa thu và phiếu báo hư hỏng đang mở trong nhà trọ."
          actions={
            <Link
              className={buttonVariants({
                variant: 'secondary',
                className: 'h-9 px-3.5 text-[13px] font-semibold',
              })}
              href="/owner/invoices"
            >
              Hóa đơn
            </Link>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard
              label="Phòng chưa thanh toán"
              value={String(overview.unpaidRoomCount)}
              hint={`${overview.unpaidInvoiceCount} hóa đơn · ${formatMoney(overview.unpaidAmount)}`}
              tone={overview.unpaidInvoiceCount > 0 ? 'warn' : 'neutral'}
            />
            <StatCard
              label="Phiếu báo hư hỏng mở"
              value={String(overview.openTicketCount)}
              hint="Mới hoặc đang xử lý"
              tone={overview.openTicketCount > 0 ? 'warn' : 'neutral'}
            />
          </div>
        </Section>
      ) : (
        <Section
          title="Tài chính"
          description="Doanh thu ghi nhận từ các hóa đơn đã thanh toán."
          actions={
            <Link
              className={buttonVariants({
                variant: 'secondary',
                className: 'h-9 px-3.5 text-[13px] font-semibold',
              })}
              href="/owner/invoices"
            >
              Hóa đơn
            </Link>
          }
        >
          <RevenueChart data={overview.monthlyRevenue} />

          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Doanh thu tháng này"
              value={formatMoney(overview.revenueThisMonth)}
              tone={overview.revenueThisMonth > 0 ? 'ok' : 'neutral'}
            />
            <StatCard label="Doanh thu năm nay" value={formatMoney(overview.revenueThisYear)} />
            <StatCard
              label="Phòng chưa thanh toán"
              value={String(overview.unpaidRoomCount)}
              hint={`${overview.unpaidInvoiceCount} hóa đơn · ${formatMoney(overview.unpaidAmount)}`}
              tone={overview.unpaidInvoiceCount > 0 ? 'warn' : 'neutral'}
            />
            <StatCard
              label="Phiếu báo hư hỏng mở"
              value={String(overview.openTicketCount)}
              hint="Mới hoặc đang xử lý"
              tone={overview.openTicketCount > 0 ? 'warn' : 'neutral'}
            />
          </div>
        </Section>
      )}

      <Section title="Lối tắt">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              href: '/owner/rooms',
              label: 'Phòng và vật dụng',
              icon: <DoorIcon />,
              hint: 'Tạo phòng, khai báo máy giặt, máy lạnh…',
            },
            ...(!isManager
              ? [
                  {
                    href: '/owner/leases',
                    label: 'Hợp đồng thuê',
                    icon: <ContractIcon />,
                    hint: 'Lọc, tìm kiếm và lập hợp đồng mới.',
                  },
                ]
              : []),
            {
              href: '/owner/invoices',
              label: 'Hóa đơn',
              icon: <BuildingIcon />,
              hint: 'Phát hành hóa đơn tháng và xác nhận thanh toán.',
            },
            {
              href: '/owner/tickets',
              label: 'Báo hư hỏng',
              icon: <AlertIcon />,
              hint: 'Theo dõi và cập nhật phiếu sự cố.',
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="border-line bg-surface hover:border-brand hover:bg-brand-soft/30 rounded-xl border px-4 py-3.5 no-underline transition-colors"
            >
              <span className="text-ink-soft inline-flex">{item.icon}</span>
              <span className="mt-2 block font-semibold">{item.label}</span>
              <span className="text-ink-muted mt-1 block text-xs">{item.hint}</span>
            </Link>
          ))}
        </div>
      </Section>
    </>
  );
}
