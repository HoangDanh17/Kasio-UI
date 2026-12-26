'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MessageSquareIcon, RefreshCwIcon, RotateCcwIcon } from 'lucide-react';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import type {
  CreateTicketPayload,
  LeaseResponse,
  PagedResponse,
  TicketPriority,
  TicketResponse,
} from '@/api/types';
import {
  Badge,
  Button,
  CloseIcon,
  DateInput,
  EmptyState,
  ErrorNote,
  Field,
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
  Textarea,
} from '@/components/ui';
import { TicketChatDialog } from '@/components/TicketChatDialog';
import { ImageUploadField } from '@/components/ImageUploader';
import { buttonVariants } from '@/components/ui/button';
import { FormError } from '@/components/FormError';
import { formatDate, formatDateOnly, formatRoomLabel } from '@/lib/format';
import { notify } from '@/lib/toast';
import {
  TICKET_PRIORITY,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS,
  TICKET_STATUS_OPTIONS,
} from '@/lib/status';

const PAGE_SIZE = 10;

export function RenterTicketsView() {
  const [tickets, setTickets] = useState<PagedResponse<TicketResponse> | null>(null);
  const [activeLeases, setActiveLeases] = useState<LeaseResponse[] | null>(null);
  const [leases, setLeases] = useState<LeaseResponse[]>([]);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showForm, setShowForm] = useState(false);
  const [leaseId, setLeaseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('Normal');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [chatTicket, setChatTicket] = useState<TicketResponse | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      if (status) query.set('status', status);
      if (from) query.set('from', `${from}T00:00:00Z`);
      if (to) query.set('to', `${to}T23:59:59Z`);

      setTickets(
        await api<PagedResponse<TicketResponse>>(`/api/tickets/me?${query.toString()}`),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [from, page, status, to]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api<PagedResponse<LeaseResponse>>('/api/leases/me?page=1&pageSize=100')
      .then((result) =>
        setActiveLeases(
          result.items.filter(
            (lease) => lease.status === 'Active' || lease.status === 'EndingSoon',
          ),
        ),
      )
      .catch(() => setActiveLeases([]));
  }, []);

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

  async function openForm() {
    setShowForm(true);
    setFormError(null);
    setLeaseId('');
    setTitle('');
    setDescription('');
    setPriority('Normal');
    setPhotoUrls([]);

    try {
      const result = await api<PagedResponse<LeaseResponse>>('/api/leases/me?page=1&pageSize=100');
      const active = result.items.filter(
        (lease) => lease.status === 'Active' || lease.status === 'EndingSoon',
      );
      setActiveLeases(active);
      setLeases(active);

      if (active.length > 0) {
        setLeaseId(active[0].id);
      }
    } catch (loadError) {
      setLeases([]);
      setFormError(loadError);
    }
  }

  function closeForm() {
    setShowForm(false);
    setFormError(null);
    setPhotoUrls([]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);

    const payload: CreateTicketPayload = {
      leaseId,
      title: title.trim(),
      description: description.trim(),
      priority,
      photoUrls,
    };

    try {
      await api<TicketResponse>('/api/tickets', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify.created('Đã gửi phiếu báo hư hỏng', { description: payload.title });
      closeForm();
      await load();
    } catch (submitError) {
      setFormError(submitError);
      notify.error(messageOf(submitError));
    } finally {
      setBusy(false);
    }
  }

  const fields = formError instanceof ApiError ? formError.fields : undefined;

  return (
    <>
      <PageHeader
        title="Báo hư hỏng"
        description="Gửi phiếu sự cố cho phòng đang thuê và theo dõi tiến độ xử lý."
        actions={
          <Button
            variant={showForm ? 'ghost' : 'primary'}
            icon={showForm ? <CloseIcon /> : <PlusIcon />}
            onClick={() => (showForm ? closeForm() : void openForm())}
            disabled={!showForm && activeLeases !== null && activeLeases.length === 0}
            title={
              activeLeases !== null && activeLeases.length === 0
                ? 'Bạn không có hợp đồng đang hiệu lực để báo hư hỏng.'
                : undefined
            }
          >
            {showForm ? 'Đóng form' : 'Báo hư hỏng'}
          </Button>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {showForm ? (
        <Section
          title="Phiếu sự cố mới"
          description="Mô tả càng rõ càng nhanh xử lý: vị trí, hiện tượng, thời điểm."
        >
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <fieldset disabled={busy} className="contents">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field
                id="ticket-lease"
                label="Phòng đang thuê"
                required
                error={fieldError(fields, 'LeaseId')}
                hint={
                  leases.length === 0
                    ? 'Bạn chưa có hợp đồng đang hiệu lực để gửi phiếu.'
                    : undefined
                }
              >
                {leases.length > 0 ? (
                  <div className="border-line bg-surface-alt/60 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2.5 text-[13px]">
                    <Badge tone="ok">Đang thuê</Badge>
                    <strong>{formatRoomLabel(leases[0].roomCode)}</strong>
                    <span className="text-ink-muted tabular-nums">
                      {formatDateOnly(leases[0].startDate)} → {formatDateOnly(leases[0].endDate)}
                    </span>
                  </div>
                ) : (
                  <div className="text-danger border-danger/30 bg-danger-soft rounded-lg border px-3 py-2.5 text-[13px]">
                    Cần có hợp đồng đang hiệu lực trước khi gửi phiếu.
                  </div>
                )}
              </Field>

              <Field id="ticket-priority" label="Mức độ" required>
                <SimpleSelect
                  id="ticket-priority"
                  value={priority}
                  onValueChange={(value) => setPriority(value as TicketPriority)}
                  options={TICKET_PRIORITY_OPTIONS.map((option) => ({
                    ...option,
                    tone: TICKET_PRIORITY[option.value as keyof typeof TICKET_PRIORITY].tone,
                  }))}
                />
              </Field>

              <Field
                id="ticket-title"
                label="Tiêu đề"
                required
                error={fieldError(fields, 'Title')}
                className="lg:col-span-2"
              >
                <Input
                  id="ticket-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Máy lạnh không mát"
                />
              </Field>

              <Field
                id="ticket-description"
                label="Mô tả chi tiết"
                required
                error={fieldError(fields, 'Description')}
                className="lg:col-span-2"
              >
                <Textarea
                  id="ticket-description"
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Máy lạnh chạy nhưng không lạnh từ tối qua…"
                />
              </Field>

              <Field
                id="ticket-photos"
                label="Ảnh hiện trạng (tối đa 10)"
                hint="Chụp rõ vị trí hư hỏng để chủ trọ xử lý nhanh hơn."
                className="lg:col-span-2"
              >
                <ImageUploadField
                  value={photoUrls}
                  onChange={setPhotoUrls}
                  max={10}
                  disabled={busy}
                  emptyHint="Chưa có ảnh. Có thể gửi phiếu không kèm ảnh."
                />
              </Field>
            </div>

            <FormError
              error={formError}
              labels={{
                LeaseId: 'Phòng đang thuê',
                Title: 'Tiêu đề',
                Description: 'Mô tả',
                Priority: 'Mức độ',
              }}
            />

            <div className="flex items-center gap-4 pt-1.5">
              <Button type="submit" loading={busy} disabled={!leaseId}>
                Gửi phiếu
              </Button>
              <Button variant="ghost" type="button" onClick={closeForm} disabled={busy}>
                Hủy
              </Button>
            </div>
            </fieldset>
          </form>
        </Section>
      ) : null}

      <Section
        title="Phiếu của tôi"
        description={tickets ? `${tickets.totalCount} phiếu.` : undefined}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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
                id="renter-tickets-from"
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
                id="renter-tickets-to"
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
                setStatus('');
                setFrom('');
                setTo('');
                setPage(1);
              }}
              disabled={!status && !from && !to}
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
        {loading && !tickets ? <Loading label="Đang tải phiếu…" /> : null}

        {tickets && tickets.items.length === 0 ? (
          <EmptyState
            title="Chưa có phiếu nào"
            body="Khi có sự cố trong phòng, gửi phiếu để chủ trọ xử lý."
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
                    <TableHead scope="col">Mức độ</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col">Gửi lúc</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Trao đổi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.items.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-semibold">{formatRoomLabel(ticket.roomCode)}</TableCell>
                      <TableCell className="max-w-[420px] whitespace-normal">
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
                      <TableCell className="w-px text-right whitespace-nowrap">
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
