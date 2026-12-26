'use client';

import { buttonVariants } from '@/components/ui/button';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { EyeIcon, RefreshCwIcon, RotateCcwIcon, SearchIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import type { PagedResponse, PlatformTenantResponse } from '@/api/types';
import {
  Badge,
  Button,
  DateInput,
  EmptyState,
  ErrorNote,
  Input,
  Loading,
  PageHeader,
  Pager,
  PlusIcon,
  Section,
  SimpleSelect,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatDate } from '@/lib/format';
import { TENANT_STATUS } from '@/lib/status';

const PAGE_SIZE = 10;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function AdminTenantsView() {
  const [tenants, setTenants] = useState<PagedResponse<PlatformTenantResponse> | null>(null);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [hasOwner, setHasOwner] = useState('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      if (appliedSearch) query.set('search', appliedSearch);
      if (status) query.set('status', status);
      if (hasOwner) query.set('hasOwner', hasOwner);
      if (createdFrom) query.set('createdFrom', createdFrom);
      if (createdTo) query.set('createdTo', createdTo);

      setTenants(
        await api<PagedResponse<PlatformTenantResponse>>(
          `/api/platform/tenants?${query.toString()}`,
        ),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, createdFrom, createdTo, hasOwner, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeFilterCount = useMemo(
    () => [appliedSearch, status, hasOwner, createdFrom, createdTo].filter(Boolean).length,
    [appliedSearch, createdFrom, createdTo, hasOwner, status],
  );

  function resetFilters() {
    setSearch('');
    setAppliedSearch('');
    setStatus('');
    setHasOwner('');
    setCreatedFrom('');
    setCreatedTo('');
    setPage(1);
  }

  return (
    <>
      <PageHeader
        title="Nhà trọ"
        description="Danh sách nhà trọ trên nền tảng, chủ sở hữu và quy mô từng nhà trọ."
        actions={
          <Link
            className={buttonVariants({
              className: 'h-9 px-3.5 text-[13px] font-semibold',
            })}
            href="/admin/onboarding"
          >
            <span className="inline-flex">
              <PlusIcon />
            </span>
            Tạo nhà trọ
          </Link>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      <Section
        title="Tất cả nhà trọ"
        description={tenants ? `${tenants.totalCount} nhà trọ phù hợp bộ lọc.` : undefined}
      >
        <div className="border-line bg-surface-alt/60 mb-4 rounded-xl border p-3">
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="relative block w-full sm:w-[280px]">
              <span className="sr-only">Tìm nhà trọ</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm theo tên, chủ trọ, email, SĐT…"
                aria-label="Tìm nhà trọ"
              />
            </label>

            <div className="w-[calc(50%-5px)] sm:w-[145px]">
            <SimpleSelect
              value={status || 'all'}
              onValueChange={(value) => {
                setStatus(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Trạng thái' },
                { value: 'Active', label: 'Hoạt động', tone: 'ok' as const },
                { value: 'Suspended', label: 'Tạm ngưng', tone: 'danger' as const },
              ]}
              ariaLabel="Lọc theo trạng thái"
            />
            </div>

            <div className="w-[calc(50%-5px)] sm:w-[145px]">
            <SimpleSelect
              value={hasOwner || 'all'}
              onValueChange={(value) => {
                setHasOwner(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Chủ sở hữu' },
                { value: 'true', label: 'Đã gắn chủ', tone: 'ok' as const },
                { value: 'false', label: 'Chưa gắn chủ', tone: 'warn' as const },
              ]}
              ariaLabel="Lọc theo chủ sở hữu"
            />
            </div>

            <label className="flex w-[calc(50%-5px)] flex-col gap-1 sm:w-[145px]">
              <span className="text-ink-muted text-[10.5px] font-semibold tracking-[0.04em] uppercase">
                Ngày tạo từ
              </span>
              <DateInput
                value={createdFrom}
                max={createdTo || undefined}
                onChange={(event) => {
                  setCreatedFrom(event.target.value);
                  setPage(1);
                }}
                placeholder="Từ ngày"
                aria-label="Ngày tạo từ"
              />
            </label>

            <label className="flex w-[calc(50%-5px)] flex-col gap-1 sm:w-[145px]">
              <span className="text-ink-muted text-[10.5px] font-semibold tracking-[0.04em] uppercase">
                Ngày tạo đến
              </span>
              <DateInput
                value={createdTo}
                min={createdFrom || undefined}
                onChange={(event) => {
                  setCreatedTo(event.target.value);
                  setPage(1);
                }}
                placeholder="Đến ngày"
                aria-label="Ngày tạo đến"
              />
            </label>
            <Button
              variant="ghost"
              icon={<RotateCcwIcon className="size-3.5" />}
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
            >
              Xóa bộ lọc
            </Button>
            <Button
              variant="ghost"
              icon={<RefreshCwIcon className="size-3.5" />}
              onClick={() => void load()}
              disabled={loading}
            >
              Làm mới
            </Button>
          </div>

          <div className="text-ink-muted mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="bg-surface border-line rounded-full border px-2 py-0.5">
              {activeFilterCount} bộ lọc
            </span>
            {loading ? 'Đang lọc…' : 'Bộ lọc áp dụng ngay khi thay đổi.'}
          </div>
        </div>

        {!tenants && !error ? <Loading /> : null}

        {tenants && tenants.items.length === 0 ? (
          <EmptyState
            title={activeFilterCount > 0 ? 'Không có kết quả' : 'Chưa có nhà trọ nào'}
            body={
              activeFilterCount > 0
                ? 'Thử nới lỏng bộ lọc hoặc xóa từ khóa tìm kiếm.'
                : 'Tạo nhà trọ đầu tiên kèm tài khoản chủ trọ trong một lần gửi.'
            }
          />
        ) : null}

        {tenants && tenants.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Nhà trọ</TableHead>
                    <TableHead scope="col">Chủ nhà trọ</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col">Cơ sở</TableHead>
                    <TableHead scope="col">Ngày tạo</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Chi tiết
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenants.items.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>
                        <Link
                          className="group flex items-center gap-2.5 no-underline"
                          href={`/admin/tenants/${tenant.id}`}
                        >
                          <span className="bg-brand-soft text-brand grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
                            {initials(tenant.name)}
                          </span>
                          <span className="group-hover:text-brand font-semibold underline-offset-[3px] group-hover:underline">
                            {tenant.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        {tenant.ownerName ? (
                          <>
                            <span className="block">{tenant.ownerName}</span>
                            <span className="text-ink-muted block text-xs">{tenant.ownerEmail}</span>
                          </>
                        ) : (
                          <Badge tone="warn">Chưa gắn chủ</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge tone={TENANT_STATUS[tenant.status].tone}>
                          {TENANT_STATUS[tenant.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="border-line bg-surface-alt inline-flex min-w-8 justify-center rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums">
                          {tenant.propertyCount}
                        </span>
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDate(tenant.createdAt)}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <Link
                          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                          href={`/admin/tenants/${tenant.id}`}
                        >
                          <EyeIcon className="size-3.5" />
                          Xem
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="divide-line border-line divide-y border-t xl:hidden">
              {tenants.items.map((tenant) => (
                <li key={tenant.id} className="py-3">
                  <Link
                    href={`/admin/tenants/${tenant.id}`}
                    className="flex items-center gap-2.5 font-semibold break-words no-underline"
                  >
                    <span className="bg-brand-soft text-brand grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
                      {initials(tenant.name)}
                    </span>
                    {tenant.name}
                  </Link>
                  {tenant.ownerName ? (
                    <>
                      <span className="mt-2 block text-[13px] break-words">{tenant.ownerName}</span>
                      <span className="text-ink-muted block text-xs break-all">
                        {tenant.ownerEmail}
                      </span>
                    </>
                  ) : (
                    <span className="mt-2 inline-block">
                      <Badge tone="warn">Chưa gắn chủ</Badge>
                    </span>
                  )}
                  <span className="text-ink-muted mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <Badge tone={TENANT_STATUS[tenant.status].tone}>
                      {TENANT_STATUS[tenant.status].label}
                    </Badge>
                    {tenant.propertyCount} cơ sở · {formatDate(tenant.createdAt)}
                  </span>
                </li>
              ))}
            </ul>

            <Pager
              page={tenants.page}
              totalPages={tenants.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>
    </>
  );
}
