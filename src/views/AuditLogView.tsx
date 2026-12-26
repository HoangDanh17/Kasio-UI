'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCwIcon, RotateCcwIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import type { AuditLogResponse, PagedResponse } from '@/api/types';
import {
  Badge,
  Button,
  DateInput,
  EmptyState,
  ErrorNote,
  Field,
  Input,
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
import { useAuth } from '@/auth/AuthProvider';
import { formatDateTime, shortId } from '@/lib/format';
import { auditActionLabel, auditEntityLabel, auditResultLabel } from '@/lib/audit';
import { roleLabel } from '@/lib/roles';

const PAGE_SIZE = 20;

export function AuditLogView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(
    async (
      nextPage = page,
      filters?: { search?: string; action?: string; from?: string; to?: string },
    ) => {
      setLoading(true);
      setError(null);

      const nextSearch = (filters?.search ?? search).trim();
      const nextAction = (filters?.action ?? action).trim();
      const nextFrom = filters?.from ?? from;
      const nextTo = filters?.to ?? to;

      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          pageSize: String(PAGE_SIZE),
        });

        if (nextSearch) params.set('search', nextSearch);
        if (nextAction) params.set('action', nextAction);
        if (nextFrom) params.set('from', `${nextFrom}T00:00:00Z`);
        if (nextTo) params.set('to', `${nextTo}T23:59:59Z`);

        const result = await api<PagedResponse<AuditLogResponse>>(
          `/api/audit-logs?${params.toString()}`,
        );

        setItems(result.items);
        setTotal(result.totalCount);
        setPage(nextPage);
      } catch (loadError) {
        setError(loadError);
      } finally {
        setLoading(false);
      }
    },
    [action, from, page, search, to],
  );

  useEffect(() => {
    void load(1);
    // Chỉ tải lần đầu; các filter dùng nút Lọc.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilters() {
    void load(1);
  }

  return (
    <>
      <PageHeader
        title="Nhật ký hoạt động"
        description={
          user?.roleName === 'admin'
            ? 'Toàn bộ hoạt động trên nền tảng: ai làm gì, trên đối tượng nào, thời gian và kết quả.'
            : 'Chỉ hoạt động thuộc nhà trọ của bạn: ai làm gì, trên đối tượng nào, thời gian và kết quả.'
        }
      />

      <Section title="Bộ lọc">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="audit-search" label="Tìm kiếm">
            <Input
              id="audit-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Người thực hiện, đối tượng, hành động…"
            />
          </Field>
          <Field id="audit-action" label="Hành động">
            <Input
              id="audit-action"
              value={action}
              onChange={(event) => setAction(event.target.value)}
              placeholder="Ví dụ: Hóa đơn"
            />
          </Field>
          <Field id="audit-from" label="Từ ngày">
            <DateInput
              id="audit-from"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
            />
          </Field>
          <Field id="audit-to" label="Đến ngày">
            <DateInput
              id="audit-to"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
            />
          </Field>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={applyFilters} disabled={loading}>
            Lọc
          </Button>
          <Button
            variant="ghost"
            icon={<RotateCcwIcon className="size-3.5" />}
            onClick={() => {
              setSearch('');
              setAction('');
              setFrom('');
              setTo('');
              void load(1, { search: '', action: '', from: '', to: '' });
            }}
            disabled={loading}
          >
            Xóa bộ lọc
          </Button>
          <Button
            variant="ghost"
            icon={<RefreshCwIcon className="size-3.5" />}
            onClick={() => void load(page)}
            disabled={loading}
          >
            Làm mới
          </Button>
          <span className="text-ink-muted text-[12.5px]">{total} bản ghi</span>
        </div>
      </Section>

      <Section title="Kết quả">
        {error ? (
          <ErrorNote message={messageOf(error)} onRetry={() => void load(page)} />
        ) : loading && items.length === 0 ? (
          <Loading label="Đang tải nhật ký…" />
        ) : items.length === 0 ? (
          <EmptyState title="Không có bản ghi" body="Thử đổi bộ lọc hoặc khoảng thời gian." />
        ) : (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Thời gian</TableHead>
                    <TableHead scope="col">Người thực hiện</TableHead>
                    <TableHead scope="col">Hành động</TableHead>
                    <TableHead scope="col">Đối tượng</TableHead>
                    <TableHead scope="col">Nhà trọ</TableHead>
                    <TableHead scope="col">Kết quả</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="tabular-nums whitespace-nowrap">
                        {formatDateTime(item.recordedAtUtc)}
                      </TableCell>
                      <TableCell>
                        <span className="block font-semibold">{item.actorName ?? 'Không xác định'}</span>
                        <span className="text-ink-muted text-xs">
                          {item.actorRole ? roleLabel(item.actorRole) : (item.actorUserId ?? '—')}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">
                        {auditActionLabel(item.eventType)}
                      </TableCell>
                      <TableCell>
                        <span className="block">{auditEntityLabel(item.entityType)}</span>
                        <span className="text-ink-muted text-xs">
                          {item.entityId ? shortId(item.entityId) : '—'}
                        </span>
                      </TableCell>
                      <TableCell className="text-ink-muted text-[12.5px]">
                        {item.tenantName ?? 'Nền tảng'}
                      </TableCell>
                      <TableCell>
                        <Badge tone={item.result === 'Success' ? 'ok' : 'warn'}>
                          {auditResultLabel(item.result)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t xl:hidden">
              {items.map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{auditActionLabel(item.eventType)}</span>
                    <Badge tone={item.result === 'Success' ? 'ok' : 'warn'}>
                      {auditResultLabel(item.result)}
                    </Badge>
                  </div>
                  <p className="text-ink-muted mt-1 text-[12.5px]">
                    {formatDateTime(item.recordedAtUtc)} · {item.actorName ?? 'Không xác định'}
                  </p>
                  <p className="text-ink-muted text-[12px]">
                    {auditEntityLabel(item.entityType)}
                    {item.entityId ? ` · ${shortId(item.entityId)}` : ''}
                    {item.tenantName ? ` · ${item.tenantName}` : ''}
                  </p>
                </li>
              ))}
            </ul>

            <Pager
              page={page}
              totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              onChange={(nextPage) => void load(nextPage)}
              disabled={loading}
            />
          </>
        )}
      </Section>
    </>
  );
}
