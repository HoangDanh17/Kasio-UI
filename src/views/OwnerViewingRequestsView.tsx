'use client';

import { useCallback, useEffect, useState } from 'react';
import { PhoneIcon, RefreshCwIcon, RotateCcwIcon, SearchIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import type { PagedResponse, ViewingRequestResponse } from '@/api/types';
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
import { VIEWING_STATUS, VIEWING_STATUS_OPTIONS } from '@/lib/status';
import { notify } from '@/lib/toast';

const PAGE_SIZE = 10;

const FILTER_OPTIONS = [
  {
    value: 'Contacted,Scheduled',
    label: 'Đã liên hệ / Đã hẹn',
    tone: 'info' as const,
  },
  ...VIEWING_STATUS_OPTIONS.filter(
    (option) => option.value !== 'Contacted' && option.value !== 'Scheduled',
  ),
];

const ACTION_VARIANTS: Record<string, 'create' | 'primary' | 'danger' | 'ghost'> = {
  Contacted: 'create',
  Scheduled: 'create',
  Completed: 'primary',
  Cancelled: 'danger',
  Closed: 'ghost',
};

const NEXT_STATUSES: Record<string, string[]> = {
  New: ['Scheduled', 'Cancelled', 'Closed'],
  Contacted: ['Scheduled', 'Completed', 'Cancelled', 'Closed'],
  Scheduled: ['Completed', 'Cancelled', 'Closed'],
  Completed: ['Closed'],
};

export function OwnerViewingRequestsView() {
  const [requests, setRequests] = useState<PagedResponse<ViewingRequestResponse> | null>(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (status) query.set('status', status);
      if (appliedSearch) query.set('search', appliedSearch);
      if (from) query.set('from', `${from}T00:00:00Z`);
      if (to) query.set('to', `${to}T23:59:59Z`);

      setRequests(
        await api<PagedResponse<ViewingRequestResponse>>(
          `/api/viewing-requests?${query.toString()}`,
        ),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, from, page, status, to]);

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

  async function changeStatus(request: ViewingRequestResponse, nextStatus: string) {
    setBusyId(request.id);
    setActionError(null);

    try {
      await api<ViewingRequestResponse>(`/api/viewing-requests/${request.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify.updated('Đã cập nhật yêu cầu xem', {
        description: `${request.seekerName} · ${
          VIEWING_STATUS[nextStatus as keyof typeof VIEWING_STATUS]?.label ?? nextStatus
        }`,
      });
      await load();
    } catch (updateError) {
      setActionError(updateError);
      notify.error(messageOf(updateError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Yêu cầu xem phòng"
        description="Seeker gửi từ marketplace; liên hệ và cập nhật trạng thái xử lý."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      <Section
        title="Danh sách yêu cầu"
        description={requests ? `${requests.totalCount} yêu cầu.` : undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative block w-full sm:w-52">
              <span className="sr-only">Tìm người xem</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tên hoặc số điện thoại…"
              />
            </label>
            <SimpleSelect
              className="w-44"
              value={status || null}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              placeholder="Trạng thái"
              options={FILTER_OPTIONS}
            />
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted text-xs">Từ</span>
              <DateInput
                id="viewing-from"
                className="w-32"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
                aria-label="Lọc từ ngày"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted text-xs">Đến</span>
              <DateInput
                id="viewing-to"
                className="w-32"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
                aria-label="Lọc đến ngày"
              />
            </div>
            <Button
              variant="ghost"
              icon={<RotateCcwIcon className="size-3.5" />}
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setStatus('');
                setFrom('');
                setTo('');
                setPage(1);
              }}
              disabled={!search.trim() && !appliedSearch && !status && !from && !to}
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
        }
      >
        {loading ? (
          <Loading />
        ) : !requests || requests.items.length === 0 ? (
          <EmptyState
            title="Chưa có yêu cầu"
            body="Khi có người xem phòng gửi yêu cầu từ marketplace, yêu cầu sẽ xuất hiện tại đây."
          />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:hidden">
              {requests.items.map((request) => {
                const meta = VIEWING_STATUS[request.status];
                const nextStatuses = NEXT_STATUSES[request.status] ?? [];

                return (
                  <article
                    key={request.id}
                    className="border-line bg-surface min-w-0 overflow-hidden rounded-xl border p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold">{request.seekerName}</p>
                        <a
                          href={`tel:${request.seekerPhone}`}
                          className="text-brand mt-0.5 inline-flex items-center gap-1 text-xs"
                        >
                          <PhoneIcon className="size-3.5" /> {request.seekerPhone}
                        </a>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <p className="text-ink-muted mt-2 text-xs">
                      {request.listingTitle}
                    </p>
                    <p className="text-ink-muted mt-1 text-xs">
                      Mong muốn: {request.desiredAt ? formatDate(request.desiredAt) : '—'}
                      {' · '}Nhận {formatDate(request.createdAt)}
                    </p>

                    {request.message ? (
                      <p className="text-ink-muted mt-2 text-xs whitespace-pre-line">
                        {request.message}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {nextStatuses.map((nextStatus) => (
                        <Button
                          key={nextStatus}
                          variant={ACTION_VARIANTS[nextStatus] ?? 'ghost'}
                          className="h-8 flex-1 px-2 text-xs"
                          loading={busyId === request.id}
                          onClick={() => void changeStatus(request, nextStatus)}
                        >
                          {VIEWING_STATUS[nextStatus as keyof typeof VIEWING_STATUS].label}
                        </Button>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>

          <div className="border-line hidden overflow-x-auto rounded-xl border xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Người xem</TableHead>
                  <TableHead>Tin đăng</TableHead>
                  <TableHead>Thời gian mong muốn</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Nhận lúc</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.items.map((request) => {
                  const meta = VIEWING_STATUS[request.status];
                  const nextStatuses = NEXT_STATUSES[request.status] ?? [];

                  return (
                    <TableRow key={request.id}>
                      <TableCell>
                        <span className="block font-semibold">{request.seekerName}</span>
                        <a
                          href={`tel:${request.seekerPhone}`}
                          className="text-brand mt-0.5 inline-flex items-center gap-1 text-xs"
                        >
                          <PhoneIcon className="size-3.5" /> {request.seekerPhone}
                        </a>
                        {request.message ? (
                          <span className="text-ink-muted mt-1 block max-w-[360px] text-xs whitespace-pre-line">
                            {request.message}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="max-w-[240px]">
                        <span className="block text-sm">{request.listingTitle}</span>
                      </TableCell>
                      <TableCell className="text-ink-muted text-xs">
                        {request.desiredAt ? formatDate(request.desiredAt) : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className="text-ink-muted text-xs">
                        {formatDate(request.createdAt)}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <div className="flex flex-nowrap justify-end gap-1.5">
                          {nextStatuses.map((nextStatus) => (
                            <Button
                              key={nextStatus}
                              variant={ACTION_VARIANTS[nextStatus] ?? 'ghost'}
                              className="h-7 px-2 text-xs"
                              disabled={busyId === request.id}
                              onClick={() => void changeStatus(request, nextStatus)}
                            >
                              {VIEWING_STATUS[nextStatus as keyof typeof VIEWING_STATUS].label}
                            </Button>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </>
        )}

        {requests ? (
          <Pager page={page} totalPages={requests.totalPages} onChange={setPage} disabled={loading} />
        ) : null}
      </Section>
    </>
  );
}
