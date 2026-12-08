'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import type { PagedResponse, TicketResponse, TicketStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { TicketChatDialog } from '@/components/TicketChatDialog';
import { buttonVariants } from '@/components/ui/button';
import {
  Badge,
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

      setTickets(await api<PagedResponse<TicketResponse>>(`/api/tickets?${query.toString()}`));
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(ticketId: string, nextStatus: string) {
    setActionError(null);
    setBusyId(ticketId);

    try {
      await api<TicketResponse>(`/api/tickets/${ticketId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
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
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Input
              className="w-full sm:w-56"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm phòng, tiêu đề…"
              aria-label="Tìm phiếu sự cố"
            />
            <SimpleSelect
              className="w-full sm:w-48"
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
            <div className="border-line hidden border-t md:block">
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
                      <TableCell className="font-semibold">{ticket.roomCode}</TableCell>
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

            <ul className="border-line divide-line divide-y border-t md:hidden">
              {tickets.items.map((ticket) => (
                <li key={ticket.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-semibold break-words">
                        {ticket.roomCode} · {ticket.title}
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
