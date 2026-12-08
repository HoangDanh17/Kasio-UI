'use client';

import { useCallback, useEffect, useState } from 'react';
import { EyeIcon, RotateCcwIcon } from 'lucide-react';
import { api, assetUrl, messageOf } from '@/api/client';
import { buttonVariants } from '@/components/ui/button';
import type { InvoiceResponse, PagedResponse } from '@/api/types';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNote,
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
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SingleImageUpload } from '@/components/ImageUploader';
import { formatDate, formatDateOnly, formatMoney, meterBreakdown } from '@/lib/format';
import { INVOICE_STATUS, INVOICE_STATUS_OPTIONS } from '@/lib/status';

const PAGE_SIZE = 10;
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: `Tháng ${index + 1}`,
}));
const YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 7 }, (_, index) => {
  const value = String(YEAR - 3 + index);
  return { value, label: value };
});

export function RenterInvoicesView() {
  const [invoices, setInvoices] = useState<PagedResponse<InvoiceResponse> | null>(null);
  const [selected, setSelected] = useState<InvoiceResponse | null>(null);
  const [status, setStatus] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofUrl, setProofUrl] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeBusy, setDisputeBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      if (status) query.set('status', status);
      if (month) query.set('month', month);
      if (year) query.set('year', year);

      const result = await api<PagedResponse<InvoiceResponse>>(
        `/api/invoices/me?${query.toString()}`,
      );
      setInvoices(result);
      setSelected((current) =>
        current ? (result.items.find((item) => item.id === current.id) ?? current) : null,
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [month, page, status, year]);

  useEffect(() => {
    void load();
  }, [load]);

  const filterCount = [status, month, year].filter(Boolean).length;

  function resetFilters() {
    setStatus('');
    setMonth('');
    setYear('');
    setPage(1);
  }

  async function act(
    invoiceId: string,
    action: 'confirm' | 'dispute' | 'payment',
    proof?: string,
  ) {
    setBusy(true);
    setActionError(null);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${invoiceId}/${action}`, {
        method: 'POST',
        body: action === 'payment' ? JSON.stringify({ proofUrl: proof ?? null }) : undefined,
      });
      setSelected(updated);
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
    } finally {
      setBusy(false);
    }
  }

  async function submitPayment() {
    if (!selected) return;

    setPaymentBusy(true);
    setActionError(null);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${selected.id}/payment`, {
        method: 'POST',
        body: JSON.stringify({ proofUrl: proofUrl || null }),
      });
      setSelected(updated);
      setProofOpen(false);
      setProofUrl('');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
    } finally {
      setPaymentBusy(false);
    }
  }

  async function submitDispute() {
    if (!selected) return;

    setDisputeBusy(true);
    setActionError(null);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${selected.id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason.trim() || null }),
      });
      setSelected(updated);
      setDisputeOpen(false);
      setDisputeReason('');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
    } finally {
      setDisputeBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        description="Hóa đơn tiền phòng, điện nước của các hợp đồng bạn đại diện."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {selected ? (
        <Section
          title={`Hóa đơn ${selected.roomCode} · kỳ ${selected.periodMonth}/${selected.periodYear}`}
          description={`Hạn thanh toán ${formatDateOnly(selected.dueDate)} · ${
            INVOICE_STATUS[selected.status].label
          }`}
          actions={
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Đóng
            </Button>
          }
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="border-line overflow-hidden rounded-xl border">
              <Table>
                <TableBody>
                  {[
                    { label: 'Tiền phòng', amount: selected.roomRent },
                    {
                      label: 'Tiền điện',
                      amount: selected.electricity,
                      hint:
                        meterBreakdown(
                          selected.electricityPreviousReading,
                          selected.electricityCurrentReading,
                          selected.electricityUsage,
                          selected.electricityUnitPrice,
                          'kWh',
                        ),
                    },
                    {
                      label: 'Tiền nước',
                      amount: selected.water,
                      hint:
                        meterBreakdown(
                          selected.waterPreviousReading,
                          selected.waterCurrentReading,
                          selected.waterUsage,
                          selected.waterUnitPrice,
                          'm³',
                        ),
                    },
                    { label: 'Phí dịch vụ', amount: selected.serviceFee },
                    { label: 'Phụ phí khác', amount: selected.otherFee },
                  ].map((item) => (
                    <TableRow key={item.label}>
                      <TableCell>
                        <span className="block">{item.label}</span>
                        {item.hint ? (
                          <span className="text-ink-muted block text-[11px] tabular-nums">
                            {item.hint}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMoney(item.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell className="font-semibold">Tổng cộng</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatMoney(selected.total)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3">
              <div className="border-line rounded-xl border px-4 py-3.5">
                <p className="text-ink-muted text-xs">Trạng thái</p>
                <div className="mt-1.5">
                  <Badge tone={INVOICE_STATUS[selected.status].tone}>
                    {INVOICE_STATUS[selected.status].label}
                  </Badge>
                </div>
                {selected.note ? (
                  <p className="text-ink-muted mt-3 text-[13px] whitespace-pre-line">
                    {selected.note}
                  </p>
                ) : null}
                {selected.status === 'Disputed' ? (
                  <div className="border-warn/30 bg-warn-soft/40 mt-3 rounded-lg border px-3 py-2">
                    <p className="text-warn text-[11px] font-semibold">Lý do bạn đã gửi</p>
                    <p className="text-ink-soft mt-1 text-[13px] whitespace-pre-line">
                      {selected.disputeReason || 'Chưa ghi lý do.'}
                    </p>
                    {!selected.ownerDisputeResponse ? (
                      <p className="text-ink-muted mt-2 text-[11px]">
                        Đang chờ chủ trọ phản hồi.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {selected.ownerDisputeResponse ? (
                  <div className="border-info/30 bg-info-soft/50 mt-3 rounded-lg border px-3 py-2">
                    <p className="text-info text-[11px] font-semibold">Phản hồi từ chủ trọ</p>
                    <p className="text-ink-soft mt-1 text-[13px] whitespace-pre-line">
                      {selected.ownerDisputeResponse}
                    </p>
                    {selected.disputeRespondedAt ? (
                      <p className="text-ink-muted mt-1.5 text-[11px]">
                        Gửi lúc {formatDate(selected.disputeRespondedAt)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <p className="text-ink-muted mt-3 text-xs tabular-nums">
                  Phát hành {formatDate(selected.createdAt)}
                  {selected.paidAt ? ` · thanh toán ${formatDate(selected.paidAt)}` : ''}
                </p>
                {selected.paymentProofUrl ? (
                  <a
                    href={assetUrl(selected.paymentProofUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 block"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetUrl(selected.paymentProofUrl)}
                      alt="QR hoặc minh chứng thanh toán"
                      className="border-line max-h-40 rounded-lg border object-contain"
                    />
                  </a>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                {selected.status === 'PendingRenterConfirmation' ? (
                  <>
                    <Button disabled={busy} onClick={() => void act(selected.id, 'confirm')}>
                      Xác nhận hóa đơn
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        setDisputeReason('');
                        setDisputeOpen(true);
                      }}
                    >
                      Phản hồi / khiếu nại
                    </Button>
                  </>
                ) : null}

                {selected.status === 'Issued' || selected.status === 'Overdue' ? (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      setProofUrl('');
                      setProofOpen(true);
                    }}
                  >
                    Đã chuyển khoản
                  </Button>
                ) : null}

                {selected.status === 'PaymentSubmitted' ? (
                  <p className="text-ink-muted text-[13px]">
                    Đã ghi nhận chuyển khoản. Chờ chủ trọ xác nhận.
                  </p>
                ) : null}

                {selected.status === 'Paid' ? (
                  <p className="text-brand text-[13px] font-medium">Hóa đơn đã thanh toán.</p>
                ) : null}
              </div>
            </div>
          </div>
        </Section>
      ) : null}

      <Section
        title="Danh sách hóa đơn"
        description={invoices ? `${invoices.totalCount} hóa đơn.` : undefined}
      >
        <div className="border-line bg-surface-alt/55 mb-4 rounded-xl border p-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
            <SimpleSelect
              value={status || 'all'}
              onValueChange={(value) => {
                setStatus(value === 'all' ? '' : value);
                setPage(1);
              }}
              ariaLabel="Lọc trạng thái hóa đơn"
              options={[
                { value: 'all', label: 'Trạng thái' },
                ...INVOICE_STATUS_OPTIONS.map((option) => ({
                  ...option,
                  tone: INVOICE_STATUS[option.value as keyof typeof INVOICE_STATUS].tone,
                })),
              ]}
            />
            <SimpleSelect
              value={month || 'all'}
              onValueChange={(value) => {
                setMonth(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'Theo tháng' }, ...MONTHS]}
              ariaLabel="Lọc theo tháng"
            />
            <SimpleSelect
              value={year || 'all'}
              onValueChange={(value) => {
                setYear(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'Theo năm' }, ...YEARS]}
              ariaLabel="Lọc theo năm"
            />
            <button
              type="button"
              onClick={resetFilters}
              disabled={filterCount === 0}
              className="text-ink-muted hover:text-ink inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-transparent px-2 text-xs font-medium disabled:opacity-40"
            >
              <RotateCcwIcon className="size-3.5" />
              Xóa lọc
            </button>
          </div>
        </div>
        {loading && !invoices ? <Loading label="Đang tải hóa đơn…" /> : null}

        {invoices && invoices.items.length === 0 ? (
          <EmptyState
            title="Chưa có hóa đơn"
            body="Hóa đơn do chủ trọ phát hành sẽ xuất hiện ở đây."
          />
        ) : null}

        {invoices && invoices.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col">Kỳ</TableHead>
                    <TableHead scope="col">Tổng</TableHead>
                    <TableHead scope="col">Hạn</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Chi tiết
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.items.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-semibold">{invoice.roomCode}</TableCell>
                      <TableCell className="tabular-nums">
                        {invoice.periodMonth}/{invoice.periodYear}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMoney(invoice.total)}</TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDateOnly(invoice.dueDate)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={INVOICE_STATUS[invoice.status].tone}>
                          {INVOICE_STATUS[invoice.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <button
                          type="button"
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết hóa đơn ${invoice.roomCode}`}
                          className="border-line bg-surface-alt text-ink-soft hover:bg-surface-alt/70 hover:text-ink inline-grid size-8 cursor-pointer place-items-center rounded-lg border"
                          onClick={() => setSelected(invoice)}
                        >
                          <EyeIcon className="size-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t md:hidden">
              {invoices.items.map((invoice) => (
                <li key={invoice.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="block font-semibold">
                        {invoice.roomCode} · kỳ {invoice.periodMonth}/{invoice.periodYear}
                      </span>
                      <span className="text-ink-muted block text-xs tabular-nums">
                        {formatMoney(invoice.total)} · hạn {formatDateOnly(invoice.dueDate)}
                      </span>
                    </div>
                    <Badge tone={INVOICE_STATUS[invoice.status].tone}>
                      {INVOICE_STATUS[invoice.status].label}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'mt-2' })}
                    onClick={() => setSelected(invoice)}
                  >
                    <EyeIcon className="size-3.5" />
                    Xem chi tiết
                  </button>
                </li>
              ))}
            </ul>

            <Pager
              page={invoices.page}
              totalPages={invoices.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>

      <Dialog
        open={disputeOpen}
        onOpenChange={(open) => {
          setDisputeOpen(open);
          if (!open) setDisputeReason('');
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Phản hồi hóa đơn</DialogTitle>
            <DialogDescription>
              Cho chủ trọ biết khoản nào chưa đúng. Lý do sẽ hiển thị trong chi tiết hóa đơn.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={disputeReason}
            onChange={(event) => setDisputeReason(event.target.value)}
            placeholder="Ví dụ: tiền điện tháng này cao hơn chỉ số công tơ, đề nghị kiểm tra lại…"
            disabled={disputeBusy}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisputeOpen(false)} disabled={disputeBusy}>
              Hủy
            </Button>
            <Button onClick={() => void submitDispute()} disabled={disputeBusy || !disputeReason.trim()}>
              {disputeBusy ? 'Đang gửi…' : 'Gửi phản hồi'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={proofOpen}
        onOpenChange={(open) => {
          setProofOpen(open);
          if (!open) setProofUrl('');
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận chuyển khoản</DialogTitle>
            <DialogDescription>
              Tải ảnh QR hoặc minh chứng chuyển khoản để chủ trọ đối chiếu. Ảnh không bắt buộc nhưng giúp xác nhận nhanh hơn.
            </DialogDescription>
          </DialogHeader>
          <SingleImageUpload
            value={proofUrl}
            onChange={setProofUrl}
            label="Chọn ảnh QR / minh chứng"
            disabled={paymentBusy}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setProofOpen(false)} disabled={paymentBusy}>
              Hủy
            </Button>
            <Button onClick={() => void submitPayment()} disabled={paymentBusy}>
              {paymentBusy ? 'Đang gửi…' : 'Gửi xác nhận'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
