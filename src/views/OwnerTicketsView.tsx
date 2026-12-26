'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareIcon, RefreshCwIcon, RotateCcwIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import type { PagedResponse, TicketResponse, TicketStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { TicketChatDialog } from '@/components/TicketChatDialog';
import { buttonVariants } from '@/components/ui/button';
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
import { formatDate, formatRoomLabel } from '@/lib/format';
import { notify } from '@/lib/toast';
import {
  TICKET_PRIORITY,
  TICKET_STATUS,
  TICKET_STATUS_OPTIONS,
  ticketStatusOptions,
} from '@/lib/status';

const PAGE_SIZE = 10;

export function OwnerTicketsView() {
  const { has } = useAuth();
  const [tickets, setTickets] = useState<PagedResponse<TicketResponse> | null>(null);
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
  const [chatTicket, setChatTicket] = useState<TicketResponse | null>(null);

  const canUpdate = has('ticket.update');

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

      if (status) query.set('status', status);
      if (appliedSearch) query.set('search', appliedSearch);
      if (from) query.set('from', `${from}T00:00:00Z`);
      if (to) query.set('to', `${to}T23:59:59Z`);

      setTickets(await api<PagedResponse<TicketResponse>>(`/api/tickets?${query.toString()}`));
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
    if (!tickets) return;
    const url = new URL(window.location.href);
    const ticketId = url.searchParams.get('ticket');
    if (!ticketId) return;
    const found = tickets.items.find((item) => item.id === ticketId);
    if (!found) return;
    setChatTicket(found);
    url.searchParams.delete('ticket');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [tickets]);

  async function changeStatus(ticketId: string, nextStatus: string) {
    setActionError(null);
    setBusyId(ticketId);

    try {
      await api<TicketResponse>(`/api/tickets/${ticketId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify.updated('Đã cập nhật trạng thái phiếu');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Báo hư hỏng"
        description="Phiếu sự cố do người thuê gửi. Cập nhật trạng thái khi đã xử lý."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      <Section
        title="Danh sách phiếu"
        description={tickets ? `${tickets.totalCount} phiếu.` : undefined}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2">
            <Input
              className="w-full sm:w-52"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm phòng, tiêu đề…"
              aria-label="Tìm phiếu sự cố"
            />
            <SimpleSelect
              className="w-full sm:w-40"
              value={status || 'all'}
              onValueChange={(value) => {
                setStatus(value === 'all' ? '' : value);
                setPage(1);
              }}
              ariaLabel="Lọc trạng thái phiếu"
              options={[
                { value: 'all', label: 'Trạng thái' },
                ...TICKET_STATUS_OPTIONS.map((option) => ({
                  ...option,
                  tone: TICKET_STATUS[option.value as keyof typeof TICKET_STATUS].tone,
                })),
              ]}
            />
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted text-xs">Từ</span>
              <DateInput
                id="owner-tickets-from"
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
                id="owner-tickets-to"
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
              disabled={
                !search.trim() && !appliedSearch && !status && !from && !to
              }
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
        {loading && !tickets ? <Loading label="Đang tải phiếu sự cố…" /> : null}

        {tickets && tickets.items.length === 0 ? (
          <EmptyState
            title="Chưa có phiếu nào"
            body="Khi người thuê báo hư hỏng, phiếu sẽ xuất hiện ở đây."
          />
        ) : null}

        {tickets && tickets.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col">Sự cố</TableHead>
                    <TableHead scope="col">Ưu tiên</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col">Gửi lúc</TableHead>
                    <TableHead scope="col">Trao đổi</TableHead>
                    <TableHead scope="col" className="w-44">
                      Cập nhật
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.items.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-semibold">{formatRoomLabel(ticket.roomCode)}</TableCell>
                      <TableCell className="max-w-[360px] whitespace-normal">
                        <span className="block font-medium">{ticket.title}</span>
                        <span className="text-ink-muted block text-xs">{ticket.description}</span>
                      </TableCell>
                      <TableCell>
                        <Badge tone={TICKET_PRIORITY[ticket.priority].tone}>
                          {TICKET_PRIORITY[ticket.priority].label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge tone={TICKET_STATUS[ticket.status].tone}>
                          {TICKET_STATUS[ticket.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDate(ticket.createdAt)}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          title="Mở trao đổi"
                          aria-label={`Trao đổi phiếu ${ticket.title}`}
                          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                          onClick={() => setChatTicket(ticket)}
                        >
                          <MessageSquareIcon className="size-3.5" />
                          Trao đổi
                        </button>
                      </TableCell>
                      <TableCell>
                        {canUpdate ? (
                          <SimpleSelect
                            className="w-40"
                            value={ticket.status}
                            onValueChange={(value) => void changeStatus(ticket.id, value)}
                            ariaLabel={`Trạng thái ${ticket.title}`}
                            disabled={busyId === ticket.id}
                            options={ticketStatusOptions(ticket.status as TicketStatus)}
                          />
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t xl:hidden">
              {tickets.items.map((ticket) => (
                <li key={ticket.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-semibold break-words">
                        {formatRoomLabel(ticket.roomCode)} · {ticket.title}
                      </span>
                      <span className="text-ink-muted block text-xs break-words">
                        {ticket.description}
                      </span>
                    </div>
                    <Badge tone={TICKET_STATUS[ticket.status].tone}>
                      {TICKET_STATUS[ticket.status].label}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone={TICKET_PRIORITY[ticket.priority].tone}>
                      {TICKET_PRIORITY[ticket.priority].label}
                    </Badge>
                    <span className="text-ink-muted text-xs tabular-nums">
                      {formatDate(ticket.createdAt)}
                    </span>
                    <button
                      type="button"
                      className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                      onClick={() => setChatTicket(ticket)}
                    >
                      <MessageSquareIcon className="size-3.5" />
                      Trao đổi
                    </button>
                    {canUpdate ? (
                      <SimpleSelect
                        className="ml-auto w-40"
                        value={ticket.status}
                        onValueChange={(value) => void changeStatus(ticket.id, value)}
                        ariaLabel={`Trạng thái ${ticket.title}`}
                        disabled={busyId === ticket.id}
                        options={ticketStatusOptions(ticket.status as TicketStatus)}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>

            <Pager
              page={tickets.page}
              totalPages={tickets.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>

      <TicketChatDialog
        ticket={chatTicket}
        open={Boolean(chatTicket)}
        onOpenChange={(open) => {
          if (!open) setChatTicket(null);
        }}
      />
    </>
  );
}
