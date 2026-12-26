'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BanIcon,
  CheckCircle2Icon,
  EyeIcon,
  PencilIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react';
import { ApiError, api, assetUrl, downloadAuthenticated, fieldError, messageOf } from '@/api/client';
import type {
  ConditionReportResponse,
  InvoiceFeeItem,
  InvoiceResponse,
  InvoiceRoom,
  LeaseResponse,
  MeterReadingResponse,
  PagedResponse,
  RoomResponse,
  UpdateInvoicePayload,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { FormError } from '@/components/FormError';
import { ImageLightbox } from '@/components/ImageLightbox';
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
  MoneyInput,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  digitsOnly,
  formatDate,
  formatDateOnly,
  formatDateTime,
  formatMoney,
  formatNumber,
  meterBreakdown,
  toDateInput,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import { INVOICE_STATUS, INVOICE_STATUS_OPTIONS } from '@/lib/status';
import { notify } from '@/lib/toast';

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

type FeeDraft = { name: string; amount: string };

function RowAction({
  label,
  shortLabel = label,
  tone = 'default',
  onClick,
  children,
  disabled,
}: {
  label: string;
  shortLabel?: string;
  tone?: 'default' | 'success' | 'danger' | 'edit';
  onClick: () => void;
  children?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'success'
          ? 'border-success/30 bg-success-soft text-success hover:bg-success/15'
          : tone === 'danger'
            ? 'border-danger/30 bg-danger-soft text-danger hover:bg-danger/15'
            : tone === 'edit'
              ? 'border-[#e5b979] bg-[#fdf1df] text-[#8a5310] hover:bg-[#fbe6c8]'
              : 'border-line-strong bg-surface text-ink-soft hover:border-ink-muted hover:bg-surface-alt hover:text-ink',
      )}
    >
      {children}
      <span>{shortLabel}</span>
    </button>
  );
}

export function OwnerInvoicesView() {
  const { has } = useAuth();
  const now = new Date();
  const [invoices, setInvoices] = useState<PagedResponse<InvoiceResponse> | null>(null);
  const [rooms, setRooms] = useState<InvoiceRoom[]>([]);
  const [status, setStatus] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [roomId, setRoomId] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [detail, setDetail] = useState<InvoiceResponse | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [disputeResponse, setDisputeResponse] = useState('');
  const [extendDays, setExtendDays] = useState('7');
  const [actionBusy, setActionBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    invoice: InvoiceResponse;
    action: 'confirm-payment' | 'void';
  } | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [leases, setLeases] = useState<LeaseResponse[]>([]);
  const [leaseId, setLeaseId] = useState('');
  const [periodMonth, setPeriodMonth] = useState(String(now.getMonth() + 1));
  const [periodYear, setPeriodYear] = useState(String(now.getFullYear()));
  const [roomRent, setRoomRent] = useState('');
  const [electricityPrevious, setElectricityPrevious] = useState('');
  const [waterPrevious, setWaterPrevious] = useState('');
  const [electricityCurrent, setElectricityCurrent] = useState('');
  const [waterCurrent, setWaterCurrent] = useState('');
  const [electricityUnitPrice, setElectricityUnitPrice] = useState('3500');
  const [waterUnitPrice, setWaterUnitPrice] = useState('12000');
  const [serviceFee, setServiceFee] = useState('0');
  const [meterReplaced, setMeterReplaced] = useState(false);
  const [meterLoading, setMeterLoading] = useState(false);
  const [previousReadingNote, setPreviousReadingNote] = useState('');
  const [otherFees, setOtherFees] = useState<FeeDraft[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<unknown>(null);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [editInvoice, setEditInvoice] = useState<InvoiceResponse | null>(null);
  const [editRoomRent, setEditRoomRent] = useState('');
  const [editElectricityPrevious, setEditElectricityPrevious] = useState('');
  const [editElectricityCurrent, setEditElectricityCurrent] = useState('');
  const [editWaterPrevious, setEditWaterPrevious] = useState('');
  const [editWaterCurrent, setEditWaterCurrent] = useState('');
  const [editElectricityUnitPrice, setEditElectricityUnitPrice] = useState('3500');
  const [editWaterUnitPrice, setEditWaterUnitPrice] = useState('12000');
  const [editServiceFee, setEditServiceFee] = useState('');
  const [editOtherFees, setEditOtherFees] = useState<FeeDraft[]>([]);
  const [editDueDate, setEditDueDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editError, setEditError] = useState<unknown>(null);
  const [editBusy, setEditBusy] = useState(false);

  const canCreate = has('invoice.create');
  const canConfirmPayment = has('payment.confirm');
  const activeLease = useMemo(
    () => leases.find((lease) => lease.id === leaseId) ?? null,
    [leaseId, leases],
  );
  const unlocked = Boolean(activeLease);
  const leaseRoomCode = (lease: LeaseResponse) =>
    lease.roomCode ?? rooms.find((room) => room.roomId === lease.roomId)?.roomCode ?? 'Phòng';

  useEffect(() => {
    api<InvoiceRoom[]>('/api/invoices/rooms')
      .then(setRooms)
      .catch(() => setRooms([]));
  }, []);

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
      if (month) query.set('month', month);
      if (year) query.set('year', year);
      if (roomId) query.set('roomId', roomId);
      if (appliedSearch) query.set('search', appliedSearch);

      setInvoices(
        await api<PagedResponse<InvoiceResponse>>(`/api/invoices?${query.toString()}`),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, month, page, reloadKey, roomId, status, year]);

  useEffect(() => {
    void load();
  }, [load]);

  const fields = formError instanceof ApiError ? formError.fields : undefined;
  const electricityUsage = meterReplaced
    ? Number(electricityCurrent) || 0
    : Math.max((Number(electricityCurrent) || 0) - (Number(electricityPrevious) || 0), 0);
  const waterUsage = meterReplaced
    ? Number(waterCurrent) || 0
    : Math.max((Number(waterCurrent) || 0) - (Number(waterPrevious) || 0), 0);
  const electricityAmount = Math.round(electricityUsage * (Number(electricityUnitPrice) || 0));
  const waterAmount = Math.round(waterUsage * (Number(waterUnitPrice) || 0));
  const otherFeeTotal = otherFees.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalPreview =
    (Number(roomRent) || 0) +
    electricityAmount +
    waterAmount +
    (Number(serviceFee) || 0) +
    otherFeeTotal;
  const editElectricityUsage = Math.max(
    (Number(editElectricityCurrent) || 0) - (Number(editElectricityPrevious) || 0),
    0,
  );
  const editWaterUsage = Math.max(
    (Number(editWaterCurrent) || 0) - (Number(editWaterPrevious) || 0),
    0,
  );
  const editElectricityAmount = Math.round(
    editElectricityUsage * (Number(editElectricityUnitPrice) || 0),
  );
  const editWaterAmount = Math.round(editWaterUsage * (Number(editWaterUnitPrice) || 0));
  const filterCount = [appliedSearch, status, month, year, roomId].filter(Boolean).length;

  useEffect(() => {
    setDisputeResponse('');
    setExtendDays('7');
  }, [detail?.id]);

  function resetFilters() {
    setSearch('');
    setAppliedSearch('');
    setStatus('');
    setMonth('');
    setYear('');
    setRoomId('');
    setPage(1);
  }

  function dueDateFor(lease: LeaseResponse, monthValue: string, yearValue: string) {
    const year = Number(yearValue);
    const month = Number(monthValue);
    const daysInMonth = new Date(year, month, 0).getDate();
    const day = lease.paymentDueDay;

    // Nếu tháng không có ngày đến hạn (vd 31/02), chuyển sang ngày kế tiếp (01 tháng sau).
    return day <= daysInMonth
      ? toDateInput(new Date(year, month - 1, day))
      : toDateInput(new Date(year, month, 1));
  }

  async function refreshUntilVisible(invoiceId: string) {
    setLoading(true);

    try {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const { promise, resolve } = Promise.withResolvers<void>();
        window.setTimeout(resolve, 600);
        await promise;
        const query = new URLSearchParams({ page: '1', pageSize: String(PAGE_SIZE) });
        const result = await api<PagedResponse<InvoiceResponse>>(
          `/api/invoices?${query.toString()}`,
        );
        setInvoices(result);

        if (result.items.some((invoice) => invoice.id === invoiceId)) {
          return;
        }
      }
    } catch {
      // Lần tải kế tiếp từ effect sẽ thử lại.
    } finally {
      setLoading(false);
    }
  }

  async function openForm() {
    setShowForm(true);
    setFormError(null);
    setLeaseId('');
    setRoomRent('');
    setElectricityPrevious('');
    setWaterPrevious('');
    setElectricityCurrent('');
    setWaterCurrent('');
    setElectricityUnitPrice('3500');
    setWaterUnitPrice('12000');
    setServiceFee('0');
    setMeterReplaced(false);
    setPreviousReadingNote('');
    setOtherFees([]);
    setNote('');
    setPeriodMonth(String(now.getMonth() + 1));
    setPeriodYear(String(now.getFullYear()));
    setDueDate(toDateInput(new Date(now.getFullYear(), now.getMonth(), 10)));

    try {
      const result = await api<PagedResponse<LeaseResponse>>('/api/leases?page=1&pageSize=100');
      const active = result.items.filter(
        (lease) => lease.status === 'Active' || lease.status === 'EndingSoon',
      );
      setLeases(active);

      if (active.length === 1) {
        applyLease(active[0], String(now.getMonth() + 1), String(now.getFullYear()));
      }
    } catch (loadError) {
      setLeases([]);
      setFormError(loadError);
    }
  }

  async function loadPreviousReading(
    lease: LeaseResponse,
    nextMonth: string,
    nextYear: string,
  ) {
    setMeterLoading(true);
    setPreviousReadingNote('');

    try {
      const query = new URLSearchParams({ page: '1', pageSize: '50' });
      if (lease.roomId) query.set('roomId', lease.roomId);

      const [result, reports, room] = await Promise.all([
        api<PagedResponse<MeterReadingResponse>>(`/api/meter-readings?${query.toString()}`),
        api<ConditionReportResponse[]>(`/api/condition-reports?leaseId=${lease.id}`).catch(
          () => [],
        ),
        lease.roomId
          ? api<RoomResponse>(`/api/rooms/${lease.roomId}`).catch(() => null)
          : Promise.resolve(null),
      ]);
      const target = Number(nextYear) * 12 + Number(nextMonth);
      const previous = result.items
        .filter(
          (reading) =>
            reading.leaseId === lease.id
            && reading.periodYear * 12 + reading.periodMonth < target,
        )
        .sort(
          (left, right) =>
            right.periodYear - left.periodYear || right.periodMonth - left.periodMonth,
        )[0];
      const checkIn = reports.find(
        (report) =>
          report.type === 'CheckIn'
          && (report.electricityReading != null || report.waterReading != null),
      );

      const previousElectricity =
        previous?.electricityCurrentReading
        ?? checkIn?.electricityReading
        ?? room?.electricityReading
        ?? 0;
      const previousWater =
        previous?.waterCurrentReading
        ?? checkIn?.waterReading
        ?? room?.waterReading
        ?? 0;

      setElectricityPrevious(String(previousElectricity));
      setWaterPrevious(String(previousWater));
      setElectricityUnitPrice(String(previous?.electricityUnitPrice ?? 3500));
      setWaterUnitPrice(String(previous?.waterUnitPrice ?? 12000));

      if (previous) {
        setPreviousReadingNote(
          `Kỳ ${previous.periodMonth}/${previous.periodYear}: điện ${formatNumber(previous.electricityCurrentReading)} kWh · nước ${formatNumber(previous.waterCurrentReading)} m³`,
        );
      } else if (checkIn) {
        setPreviousReadingNote(
          `Lấy từ biên bản check-in: điện ${formatNumber(checkIn.electricityReading ?? 0)} kWh · nước ${formatNumber(checkIn.waterReading ?? 0)} m³`,
        );
      } else if (room) {
        setPreviousReadingNote(
          `Lấy từ chỉ số hiện tại của phòng: điện ${formatNumber(room.electricityReading ?? 0)} kWh · nước ${formatNumber(room.waterReading ?? 0)} m³`,
        );
      } else {
        setPreviousReadingNote('Chưa có chỉ số kỳ trước, biên bản check-in hoặc chỉ số phòng, tính từ 0.');
      }

      setElectricityCurrent(String(previousElectricity));
      setWaterCurrent(String(previousWater));
    } catch {
      setElectricityPrevious('0');
      setWaterPrevious('0');
    } finally {
      setMeterLoading(false);
    }
  }

  function applyLease(lease: LeaseResponse, nextMonth: string, nextYear: string) {
    setLeaseId(lease.id);
    setRoomRent(String(lease.rent));
    setDueDate(dueDateFor(lease, nextMonth, nextYear));
    setMeterReplaced(false);
    void loadPreviousReading(lease, nextMonth, nextYear);
  }

  function closeForm() {
    setShowForm(false);
    setFormError(null);
  }

  function changeLease(nextLeaseId: string) {
    const lease = leases.find((item) => item.id === nextLeaseId);

    if (lease) {
      applyLease(lease, periodMonth, periodYear);
    }
  }

  function changePeriod(nextMonth: string, nextYear: string) {
    setPeriodMonth(nextMonth);
    setPeriodYear(nextYear);

    if (activeLease) {
      setDueDate(dueDateFor(activeLease, nextMonth, nextYear));
      void loadPreviousReading(activeLease, nextMonth, nextYear);
    }
  }

  function failReading(message: string) {
    setReadingError(message);
    document
      .getElementById('invoice-elec-current')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReadingError(null);

    if (!leaseId) {
      return;
    }

    if (!electricityCurrent.trim() || !waterCurrent.trim()) {
      failReading('Nhập chỉ số điện và nước hiện tại trước khi phát hành hóa đơn.');
      return;
    }

    const readingElectricity = Number(electricityCurrent);
    const readingWater = Number(waterCurrent);

    if (!Number.isInteger(readingElectricity) || !Number.isInteger(readingWater)) {
      failReading('Chỉ số điện và nước phải là số nguyên (ví dụ 1314 hoặc 1315).');
      return;
    }

    if (
      !meterReplaced &&
      (readingElectricity < (Number(electricityPrevious) || 0) ||
        readingWater < (Number(waterPrevious) || 0))
    ) {
      failReading('Chỉ số hiện tại không được nhỏ hơn chỉ số kỳ trước.');
      return;
    }

    setBusy(true);
    setFormError(null);

    const feeItems: InvoiceFeeItem[] = otherFees
      .map((item) => ({ name: item.name.trim(), amount: Number(item.amount) || 0 }))
      .filter((item) => item.name.length > 0 || item.amount > 0);
    const noteParts = [note.trim()].filter(Boolean);

    const payload = {
      leaseId,
      periodYear: Number(periodYear),
      periodMonth: Number(periodMonth),
      electricityCurrentReading: Number(electricityCurrent) || 0,
      waterCurrentReading: Number(waterCurrent) || 0,
      electricityPreviousReading: meterReplaced ? 0 : Number(electricityPrevious) || 0,
      waterPreviousReading: meterReplaced ? 0 : Number(waterPrevious) || 0,
      electricityUnitPrice: Number(electricityUnitPrice) || 0,
      waterUnitPrice: Number(waterUnitPrice) || 0,
      meterReplaced,
      roomRent: Number(roomRent) || 0,
      serviceFee: Number(serviceFee) || 0,
      otherFee: feeItems.length > 0
        ? feeItems.reduce((sum, item) => sum + item.amount, 0)
        : otherFeeTotal,
      otherFees: feeItems,
      dueDate,
      note: noteParts.length > 0 ? noteParts.join('\n') : null,
    };

    try {
      const created = await api<InvoiceResponse>('/api/invoices/with-reading', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify.created('Đã phát hành hóa đơn', {
        description: `${activeLease ? leaseRoomCode(activeLease) : 'Hợp đồng'} · kỳ ${periodMonth}/${periodYear}`,
      });
      closeForm();
      setStatus('');
      setMonth('');
      setYear('');
      setRoomId('');
      setSearch('');
      setAppliedSearch('');
      setPage(1);
      setReloadKey((current) => current + 1);
      void refreshUntilVisible(created.id);
    } catch (submitError) {
      setFormError(submitError);
    } finally {
      setBusy(false);
    }
  }

  async function respondToDispute() {
    if (!detail || !disputeResponse.trim()) return;

    setActionError(null);
    setActionBusy(true);

    try {
      const updated = await api<InvoiceResponse>(
        `/api/invoices/${detail.id}/dispute-response`,
        {
          method: 'POST',
          body: JSON.stringify({ response: disputeResponse.trim() }),
        },
      );
      setDetail(updated);
      setDisputeResponse('');
      notify.updated('Đã gửi phản hồi cho người thuê');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
    } finally {
      setActionBusy(false);
    }
  }

  async function extendDueDate() {
    if (!detail) return;

    setActionError(null);
    setActionBusy(true);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${detail.id}/extend`, {
        method: 'POST',
        body: JSON.stringify({ days: Number(extendDays) || 0 }),
      });
      setDetail(updated);
      notify.updated('Đã gia hạn hạn thanh toán');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
    } finally {
      setActionBusy(false);
    }
  }

  async function act(invoiceId: string, action: 'confirm-payment' | 'void') {
    setActionError(null);
    setActionBusy(true);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${invoiceId}/${action}`, {
        method: 'POST',
      });
      setDetail((current) => (current?.id === updated.id ? updated : current));
      if (action === 'confirm-payment') {
        notify.created('Đã xác nhận thu tiền');
      } else {
        notify.deleted('Đã hủy hóa đơn');
      }
      await load();
      return true;
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
      return false;
    } finally {
      setActionBusy(false);
    }
  }

  function openEditInvoice(invoice: InvoiceResponse) {
    if (invoice.status === 'Paid' || invoice.status === 'Void') return;

    setEditInvoice(invoice);
    setEditRoomRent(String(invoice.roomRent));
    setEditElectricityPrevious(String(invoice.electricityPreviousReading ?? 0));
    setEditElectricityCurrent(String(invoice.electricityCurrentReading ?? 0));
    setEditWaterPrevious(String(invoice.waterPreviousReading ?? 0));
    setEditWaterCurrent(String(invoice.waterCurrentReading ?? 0));
    const fallbackElectricityPrice =
      invoice.electricityUnitPrice > 0
        ? invoice.electricityUnitPrice
        : invoice.electricityUsage > 0 && invoice.electricity > 0
          ? Math.round(invoice.electricity / invoice.electricityUsage)
          : 3500;
    const fallbackWaterPrice =
      invoice.waterUnitPrice > 0
        ? invoice.waterUnitPrice
        : invoice.waterUsage > 0 && invoice.water > 0
          ? Math.round(invoice.water / invoice.waterUsage)
          : 12000;
    setEditElectricityUnitPrice(String(fallbackElectricityPrice));
    setEditWaterUnitPrice(String(fallbackWaterPrice));
    setEditServiceFee(String(invoice.serviceFee));
    setEditOtherFees(
      invoice.otherFeeItems?.length
        ? invoice.otherFeeItems.map((item) => ({
            name: item.name,
            amount: String(item.amount),
          }))
        : invoice.otherFee > 0
          ? [{ name: 'Phụ phí khác', amount: String(invoice.otherFee) }]
          : [],
    );
    setEditDueDate(invoice.dueDate.slice(0, 10));
    setEditNote(invoice.note ?? '');
    setEditError(null);
  }

  async function saveInvoiceEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editInvoice) return;

    if (!editDueDate) {
      setEditError(new ApiError(400, 'Chọn hạn thanh toán.'));
      return;
    }

    setEditBusy(true);
    setEditError(null);

    const feeItems: InvoiceFeeItem[] = editOtherFees
      .map((item) => ({
        name: item.name.trim(),
        amount: Number(item.amount) || 0,
      }))
      .filter((item) => item.name.length > 0 || item.amount > 0);

    try {
      const updated = await api<InvoiceResponse>(`/api/invoices/${editInvoice.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          roomRent: Number(editRoomRent) || 0,
          electricity: editElectricityAmount,
          water: editWaterAmount,
          serviceFee: Number(editServiceFee) || 0,
          otherFee: feeItems.reduce((sum, item) => sum + item.amount, 0),
          otherFees: feeItems,
          dueDate: editDueDate,
          note: editNote.trim() || null,
          electricityPreviousReading: Number(editElectricityPrevious) || 0,
          electricityCurrentReading: Number(editElectricityCurrent) || 0,
          waterPreviousReading: Number(editWaterPrevious) || 0,
          waterCurrentReading: Number(editWaterCurrent) || 0,
          electricityUnitPrice: Number(editElectricityUnitPrice) || 0,
          waterUnitPrice: Number(editWaterUnitPrice) || 0,
        } satisfies UpdateInvoicePayload),
      });
      setEditInvoice(null);
      setDetail((current) => (current?.id === updated.id ? updated : current));
      notify.updated('Đã cập nhật hóa đơn', {
        description: 'Hóa đơn quay về trạng thái chờ người thuê xác nhận.',
      });
      await load();
    } catch (saveError) {
      setEditError(saveError);
      notify.error(messageOf(saveError));
    } finally {
      setEditBusy(false);
    }
  }

  async function confirmPendingAction() {
    if (!pendingAction) return;

    const succeeded = await act(pendingAction.invoice.id, pendingAction.action);
    if (succeeded) setPendingAction(null);
  }

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        description="Phát hành hóa đơn tiền phòng, điện nước và theo dõi thanh toán."
        actions={
          canCreate ? (
            <Button
              variant={showForm ? 'ghost' : 'primary'}
              icon={showForm ? <CloseIcon /> : <PlusIcon />}
              onClick={() => (showForm ? closeForm() : void openForm())}
            >
              {showForm ? 'Đóng form' : 'Tạo hóa đơn'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {showForm ? (
        <Section
          title="Hóa đơn mới"
          description="Chọn hợp đồng, nhập chỉ số điện nước hiện tại. Hệ thống tự lấy chỉ số kỳ trước, tính tiêu thụ và gửi hóa đơn cho người thuê xác nhận."
        >
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <fieldset disabled={busy} className="contents">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Field
                id="invoice-lease"
                label="Hợp đồng"
                required
                error={fieldError(fields, 'LeaseId')}
                hint={leases.length === 0 ? 'Không có hợp đồng đang hiệu lực.' : undefined}
                className="xl:col-span-2"
              >
                <SimpleSelect
                  id="invoice-lease"
                  className="w-full"
                  value={leaseId || null}
                  onValueChange={changeLease}
                  placeholder="Chọn hợp đồng / phòng đang thuê…"
                  disabled={leases.length === 0}
                  options={leases.map((lease) => ({
                    value: lease.id,
                    label: `${leaseRoomCode(lease)} · ${lease.renterFullName}`,
                    description: `${formatDateOnly(lease.startDate)} → ${formatDateOnly(lease.endDate)} · ${formatMoney(lease.rent)}/tháng`,
                    tone: 'ok' as const,
                  }))}
                />
              </Field>

              {activeLease ? (
                <div className="border-line bg-surface-alt/60 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border px-4 py-3 xl:col-span-2">
                  <span className="text-ink-muted text-xs">Phòng</span>
                  <strong>{leaseRoomCode(activeLease)}</strong>
                  <span className="text-ink-muted text-xs">Người thuê</span>
                  <strong>{activeLease.renterFullName}</strong>
                  <span className="text-ink-muted text-xs">Tiền phòng</span>
                  <strong className="tabular-nums">{formatMoney(Number(roomRent) || 0)}</strong>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <Field
                  id="invoice-month"
                  label="Kỳ tháng"
                  required
                  error={fieldError(fields, 'PeriodMonth')}
                >
                  <SimpleSelect
                    id="invoice-month"
                    value={periodMonth}
                    onValueChange={(value) => changePeriod(value, periodYear)}
                    options={MONTHS}
                    disabled={!unlocked}
                  />
                </Field>
                <Field id="invoice-year" label="Năm" required error={fieldError(fields, 'PeriodYear')}>
                  <SimpleSelect
                    id="invoice-year"
                    value={periodYear}
                    onValueChange={(value) => changePeriod(periodMonth, value)}
                    options={YEARS}
                    disabled={!unlocked}
                  />
                </Field>
              </div>

              <Field id="invoice-due" label="Hạn thanh toán" required error={fieldError(fields, 'DueDate')}>
                <DateInput
                  id="invoice-due"
                  value={dueDate}
                  min={toDateInput(new Date(Number(periodYear), Number(periodMonth) - 1, 1))}
                  onChange={(event) => setDueDate(event.target.value)}
                  disabled={!unlocked}
                />
              </Field>

              <div className="border-line bg-surface-alt/60 rounded-xl border px-4 py-3 xl:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-ink-soft text-[12.5px] font-semibold">Chỉ số kỳ này</p>
                  <p className="text-ink-muted text-[11.5px]">
                    {meterLoading
                      ? 'Đang tìm chỉ số kỳ trước…'
                      : previousReadingNote || 'Chưa có chỉ số kỳ trước, chỉ số trước tính từ 0.'}
                  </p>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Field
                    id="invoice-elec-prev"
                    label="Điện trước (kWh)"
                    hint={meterReplaced ? 'Đã thay đồng hồ → 0' : 'Tự lấy kỳ trước, có thể sửa'}
                  >
                    <Input
                      id="invoice-elec-prev"
                      type="text"
                      inputMode="numeric"
                      value={meterReplaced ? '0' : electricityPrevious}
                      onChange={(event) => {
                        setElectricityPrevious(digitsOnly(event.target.value));
                        setReadingError(null);
                      }}
                      disabled={!unlocked || meterReplaced}
                      placeholder="VD: 1314"
                      className="bg-surface-alt tabular-nums disabled:cursor-not-allowed disabled:opacity-100"
                    />
                  </Field>
                  <Field
                    id="invoice-elec-current"
                    label="Điện hiện tại (kWh)"
                    hint="Số nguyên, không nhỏ hơn chỉ số kỳ trước."
                    required
                    error={fieldError(fields, 'ElectricityCurrentReading')}
                  >
                    <Input
                      id="invoice-elec-current"
                      type="text"
                      inputMode="numeric"
                      value={electricityCurrent}
                      onChange={(event) => {
                        setElectricityCurrent(digitsOnly(event.target.value));
                        setReadingError(null);
                      }}
                      disabled={!unlocked}
                      placeholder="VD: 1314"
                    />
                  </Field>
                  <Field id="invoice-water-prev" label="Nước trước (m³)" hint={meterReplaced ? 'Đã thay đồng hồ → 0' : 'Tự lấy kỳ trước, có thể sửa'}>
                    <Input
                      id="invoice-water-prev"
                      type="text"
                      inputMode="numeric"
                      value={meterReplaced ? '0' : waterPrevious}
                      onChange={(event) => {
                        setWaterPrevious(digitsOnly(event.target.value));
                        setReadingError(null);
                      }}
                      disabled={!unlocked || meterReplaced}
                      placeholder="VD: 88"
                      className="bg-surface-alt tabular-nums disabled:cursor-not-allowed disabled:opacity-100"
                    />
                  </Field>
                  <Field
                    id="invoice-water-current"
                    label="Nước hiện tại (m³)"
                    hint="Số nguyên, không nhỏ hơn chỉ số kỳ trước."
                    required
                    error={fieldError(fields, 'WaterCurrentReading')}
                  >
                    <Input
                      id="invoice-water-current"
                      type="text"
                      inputMode="numeric"
                      value={waterCurrent}
                      onChange={(event) => {
                        setWaterCurrent(digitsOnly(event.target.value));
                        setReadingError(null);
                      }}
                      disabled={!unlocked}
                      placeholder="VD: 88"
                    />
                  </Field>
                  <Field id="invoice-elec-price" label="Đơn giá điện (đ/kWh)" error={fieldError(fields, 'ElectricityUnitPrice')}>
                    <MoneyInput
                      id="invoice-elec-price"
                      value={electricityUnitPrice}
                      onChange={setElectricityUnitPrice}
                      disabled={!unlocked}
                    />
                  </Field>
                  <Field id="invoice-water-price" label="Đơn giá nước (đ/m³)" error={fieldError(fields, 'WaterUnitPrice')}>
                    <MoneyInput
                      id="invoice-water-price"
                      value={waterUnitPrice}
                      onChange={setWaterUnitPrice}
                      disabled={!unlocked}
                    />
                  </Field>
                  <Field
                    id="invoice-service-fee"
                    label="Phí dịch vụ (VND)"
                    error={fieldError(fields, 'ServiceFee')}
                  >
                    <MoneyInput
                      id="invoice-service-fee"
                      value={serviceFee}
                      onChange={setServiceFee}
                      disabled={!unlocked}
                    />
                  </Field>
                  <label className="flex items-center gap-2 text-[13px] xl:col-span-4">
                    <input
                      type="checkbox"
                      checked={meterReplaced}
                      onChange={(event) => {
                        setMeterReplaced(event.target.checked);
                        if (event.target.checked) {
                          setElectricityCurrent('');
                          setWaterCurrent('');
                        } else {
                          setElectricityCurrent(String(electricityPrevious));
                          setWaterCurrent(String(waterPrevious));
                        }
                      }}
                      disabled={!unlocked}
                    />
                    Đã thay đồng hồ trong kỳ này (tính lại từ 0)
                  </label>
                </div>
                <div className="text-ink-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
                  <span>Điện dùng: {formatNumber(electricityUsage)} kWh</span>
                  <span>Nước dùng: {formatNumber(waterUsage)} m³</span>
                  <Badge tone="warn">Chỉ số chờ người thuê xác nhận</Badge>
                </div>
              </div>
              <div className="border-line bg-surface-alt/60 rounded-xl border p-3.5 xl:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-ink-soft text-[13px] font-semibold">Phụ phí khác</p>
                    <p className="text-ink-muted mt-0.5 text-xs">
                      Thêm từng khoản phụ phí gồm tên và số tiền. Không bắt buộc.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    icon={<PlusIcon />}
                    onClick={() => setOtherFees([...otherFees, { name: '', amount: '' }])}
                    disabled={!unlocked}
                  >
                    Thêm phụ phí
                  </Button>
                </div>
                {otherFees.length > 0 ? (
                  <div className="mt-3 flex flex-col gap-2">
                    {otherFees.map((fee, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_170px_auto]"
                      >
                        <Input
                          value={fee.name}
                          onChange={(event) =>
                            setOtherFees(
                              otherFees.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, name: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Tên phụ phí (VD: phí gửi xe)"
                          aria-label={`Tên phụ phí ${index + 1}`}
                          disabled={!unlocked}
                        />
                        <MoneyInput
                          value={fee.amount}
                          onChange={(amount) =>
                            setOtherFees(
                              otherFees.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, amount } : item,
                              ),
                            )
                          }
                          placeholder="0"
                          aria-label={`Số tiền phụ phí ${index + 1}`}
                          disabled={!unlocked}
                        />
                        <button
                          type="button"
                          aria-label={`Xóa phụ phí ${index + 1}`}
                          onClick={() =>
                            setOtherFees(otherFees.filter((_, itemIndex) => itemIndex !== index))
                          }
                          disabled={!unlocked}
                          className="border-danger/25 bg-danger-soft text-danger hover:bg-danger/15 inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border disabled:opacity-50"
                        >
                          <Trash2Icon className="size-4" />
                        </button>
                      </div>
                    ))}
                    <p className="text-ink-muted text-right text-xs">
                      Tổng phụ phí:{' '}
                      <strong className="text-ink tabular-nums">{formatMoney(otherFeeTotal)}</strong>
                    </p>
                  </div>
                ) : null}
              </div>

              <Field
                id="invoice-note"
                label="Ghi chú"
                hint="Ghi chú hiển thị cho người thuê khi xem hóa đơn (có thể ghi lý do phụ phí tại đây)."
                className="xl:col-span-2"
              >
                <Textarea
                  id="invoice-note"
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Ví dụ: chỉ số điện 120 kWh, nước 8 m³, đã bao gồm phí dịch vụ…"
                  disabled={!unlocked}
                />
              </Field>
            </div>

            <FormError
              error={formError}
              message={
                readingError ??
                (fields && Object.keys(fields).length > 0
                  ? 'Kiểm tra lại các trường được đánh dấu bên dưới.'
                  : undefined)
              }
              labels={{
                LeaseId: 'Hợp đồng',
                PeriodMonth: 'Kỳ tháng',
                PeriodYear: 'Năm',
                DueDate: 'Hạn thanh toán',
                ElectricityCurrentReading: 'Điện hiện tại',
                WaterCurrentReading: 'Nước hiện tại',
                ElectricityUnitPrice: 'Đơn giá điện',
                WaterUnitPrice: 'Đơn giá nước',
                RoomRent: 'Tiền phòng',
                ServiceFee: 'Phí dịch vụ',
                OtherFee: 'Phụ phí khác',
                Note: 'Ghi chú',
              }}
            />

            <div className="border-line bg-surface mt-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3">
              <span className="text-ink-muted text-[13px]">
                Tổng hóa đơn{' '}
                <span className="text-ink-muted text-[11.5px]">
                  · Điện {formatMoney(electricityAmount)} · Nước {formatMoney(waterAmount)} ·
                  Phí dịch vụ {formatMoney(Number(serviceFee) || 0)}
                  {otherFeeTotal > 0
                    ? ` · Phụ phí khác${otherFees.some((fee) => fee.name.trim())
                        ? ` (${otherFees
                            .map((fee) => fee.name.trim())
                            .filter(Boolean)
                            .join(', ')})`
                        : ''} ${formatMoney(otherFeeTotal)}`
                    : ''}
                </span>
              </span>
              <strong className="text-lg tabular-nums">{formatMoney(totalPreview)}</strong>
            </div>

            <div className="flex items-center gap-3 pt-1.5">
              <Button type="submit" loading={busy} disabled={!leaseId}>
                {busy ? 'Đang tạo…' : 'Phát hành hóa đơn'}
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
        title="Danh sách hóa đơn"
        description={invoices ? `${invoices.totalCount} hóa đơn phù hợp bộ lọc.` : undefined}
      >
        <div className="border-line bg-surface-alt/55 mb-4 rounded-xl border p-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative block w-full sm:w-[280px]">
              <span className="sr-only">Tìm hóa đơn</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm phòng, người thuê…"
                aria-label="Tìm hóa đơn"
              />
            </label>

            <div className="w-[calc(50%-5px)] sm:w-[145px]">
            <SimpleSelect
              value={month || 'all'}
              onValueChange={(value) => {
                setMonth(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'Theo tháng' }, ...MONTHS]}
              ariaLabel="Lọc theo tháng"
            />
            </div>

            <div className="w-[calc(50%-5px)] sm:w-[145px]">
            <SimpleSelect
              value={year || 'all'}
              onValueChange={(value) => {
                setYear(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[{ value: 'all', label: 'Theo năm' }, ...YEARS]}
              ariaLabel="Lọc theo năm"
            />
            </div>

            <div className="w-[calc(50%-5px)] sm:w-[145px]">
            <SimpleSelect
              value={roomId || 'all'}
              onValueChange={(value) => {
                setRoomId(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Theo phòng' },
                ...rooms.map((room) => ({ value: room.roomId, label: room.roomCode })),
              ]}
              ariaLabel="Lọc theo phòng"
            />
            </div>

            <div className="w-[calc(50%-5px)] sm:w-[170px]">
            <SimpleSelect
              value={status || 'all'}
              onValueChange={(value) => {
                setStatus(value === 'all' ? '' : value);
                setPage(1);
              }}
              ariaLabel="Lọc trạng thái hóa đơn"
              align="end"
              options={[
                { value: 'all', label: 'Trạng thái' },
                ...INVOICE_STATUS_OPTIONS.map((option) => ({
                  ...option,
                  label:
                    option.value === 'PendingRenterConfirmation'
                      ? 'Chờ xác nhận'
                      : option.value === 'PaymentSubmitted'
                        ? 'Chờ chuyển khoản'
                        : option.value === 'Disputed'
                          ? 'Có phản hồi'
                          : option.label,
                  tone: INVOICE_STATUS[option.value as keyof typeof INVOICE_STATUS].tone,
                })),
              ]}
            />
            </div>

            <Button
              variant="ghost"
              icon={<RotateCcwIcon className="size-3.5" />}
              onClick={resetFilters}
              disabled={filterCount === 0}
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
          <p className="text-ink-muted mt-2 text-xs">
            {filterCount > 0
              ? `${filterCount} bộ lọc đang bật${loading ? ' · đang tải…' : ''}`
              : 'Lọc theo tháng, năm, phòng và trạng thái.'}
          </p>
        </div>

        {loading && !invoices ? <Loading label="Đang tải hóa đơn…" /> : null}

        {invoices && invoices.items.length === 0 ? (
          <EmptyState
            title={filterCount > 0 ? 'Không có hóa đơn phù hợp' : 'Chưa có hóa đơn'}
            body={
              filterCount > 0
                ? 'Thử nới lỏng bộ lọc hoặc chọn kỳ khác.'
                : 'Tạo hóa đơn đầu tiên cho hợp đồng đang hiệu lực.'
            }
          />
        ) : null}

        {invoices && invoices.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col" className="hidden min-[1200px]:table-cell">Người thuê</TableHead>
                    <TableHead scope="col">Kỳ</TableHead>
                    <TableHead scope="col">Tổng</TableHead>
                    <TableHead scope="col">Hạn</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Hành động
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.items.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-semibold">
                        {invoice.roomCode}
                        <span className="text-ink-muted block text-xs font-normal min-[1200px]:hidden">
                          {invoice.renterFullName}
                        </span>
                      </TableCell>
                      <TableCell className="hidden min-[1200px]:table-cell">
                        {invoice.renterFullName}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {invoice.periodMonth}/{invoice.periodYear}
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {formatMoney(invoice.total)}
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDateOnly(invoice.dueDate)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={INVOICE_STATUS[invoice.status].tone}>
                          {INVOICE_STATUS[invoice.status].label}
                        </Badge>
                        {invoice.unconfirmedReading &&
                        invoice.status !== 'Void' &&
                        invoice.status !== 'Paid' ? (
                          <span className="text-warn mt-1 block text-[10.5px] font-medium">
                            Chỉ số chưa xác nhận
                          </span>
                        ) : null}
                        {invoice.unconfirmedInvoice &&
                        invoice.status !== 'Void' &&
                        invoice.status !== 'Paid' ? (
                          <span className="text-warn mt-1 block text-[10.5px] font-medium">
                            Tự phát hành sau 72 giờ
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-1.5">
                          <RowAction
                            label="Xem chi tiết"
                            shortLabel="Chi tiết"
                            onClick={() => setDetail(invoice)}
                          >
                            <EyeIcon className="size-3.5" />
                          </RowAction>
                          {canCreate &&
                          (invoice.status === 'PendingRenterConfirmation' ||
                            invoice.status === 'Disputed') ? (
                            <RowAction
                              label="Sửa hóa đơn"
                              shortLabel="Sửa"
                              tone="edit"
                              onClick={() => openEditInvoice(invoice)}
                            >
                              <PencilIcon className="size-3.5" />
                            </RowAction>
                          ) : null}
                          {canConfirmPayment &&
                          (invoice.status === 'Issued' ||
                            invoice.status === 'PaymentSubmitted' ||
                            invoice.status === 'Overdue') ? (
                            <RowAction
                              label="Xác nhận đã thu"
                              tone="success"
                              onClick={() =>
                                setPendingAction({ invoice, action: 'confirm-payment' })
                              }
                            >
                              <CheckCircle2Icon className="size-3.5" />
                            </RowAction>
                          ) : null}
                          {canCreate && invoice.status !== 'Paid' && invoice.status !== 'Void' ? (
                            <RowAction
                              label="Hủy hóa đơn"
                              shortLabel="Hủy"
                              tone="danger"
                              onClick={() => setPendingAction({ invoice, action: 'void' })}
                            >
                              <BanIcon className="size-3.5" />
                            </RowAction>
                          ) : null}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="divide-line border-line divide-y border-t md:hidden">
              {invoices.items.map((invoice) => (
                <li key={invoice.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="block font-semibold">
                        {invoice.roomCode} · {invoice.renterFullName}
                      </span>
                      <span className="text-ink-muted block text-xs tabular-nums">
                        Kỳ {invoice.periodMonth}/{invoice.periodYear} · hạn{' '}
                        {formatDateOnly(invoice.dueDate)}
                      </span>
                    </div>
                    <Badge tone={INVOICE_STATUS[invoice.status].tone}>
                      {INVOICE_STATUS[invoice.status].label}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted text-xs tabular-nums">
                      {formatMoney(invoice.total)} · tạo {formatDate(invoice.createdAt)}
                    </span>
                    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <RowAction
                        label="Xem chi tiết"
                        shortLabel="Chi tiết"
                        onClick={() => setDetail(invoice)}
                      >
                        <EyeIcon className="size-3.5" />
                      </RowAction>
                      {canCreate &&
                      (invoice.status === 'PendingRenterConfirmation' ||
                        invoice.status === 'Disputed') ? (
                        <RowAction
                          label="Sửa hóa đơn"
                          shortLabel="Sửa"
                          tone="edit"
                          onClick={() => openEditInvoice(invoice)}
                        >
                          <PencilIcon className="size-3.5" />
                        </RowAction>
                      ) : null}
                      {canCreate && invoice.status !== 'Paid' && invoice.status !== 'Void' ? (
                        <RowAction
                          label="Hủy hóa đơn"
                          shortLabel="Hủy"
                          tone="danger"
                          onClick={() => setPendingAction({ invoice, action: 'void' })}
                        >
                          <BanIcon className="size-3.5" />
                        </RowAction>
                      ) : null}
                      {canConfirmPayment &&
                      (invoice.status === 'Issued' ||
                        invoice.status === 'PaymentSubmitted' ||
                        invoice.status === 'Overdue') ? (
                        <RowAction
                          label="Xác nhận đã thu"
                          tone="success"
                          onClick={() => void act(invoice.id, 'confirm-payment')}
                        >
                          <CheckCircle2Icon className="size-3.5" />
                        </RowAction>
                      ) : null}
                    </span>
                  </div>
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

      <Dialog open={Boolean(detail)} onOpenChange={(open) => (!open ? setDetail(null) : undefined)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ReceiptTextIcon className="text-brand size-5" />
                  Hóa đơn {detail.roomCode} · {detail.periodMonth}/{detail.periodYear}
                </DialogTitle>
                <DialogDescription>
                  {detail.renterFullName} · hạn {formatDateOnly(detail.dueDate)} ·{' '}
                  {INVOICE_STATUS[detail.status].label}
                </DialogDescription>
              </DialogHeader>

              <div className="border-line divide-line divide-y rounded-xl border">
                {[
                  { label: 'Tiền phòng', amount: detail.roomRent },
                  {
                    label: 'Tiền điện',
                    amount: detail.electricity,
                    hint:
                      meterBreakdown(
                        detail.electricityPreviousReading,
                        detail.electricityCurrentReading,
                        detail.electricityUsage,
                        detail.electricityUnitPrice,
                        'kWh',
                      ),
                  },
                  {
                    label: 'Tiền nước',
                    amount: detail.water,
                    hint:
                      meterBreakdown(
                        detail.waterPreviousReading,
                        detail.waterCurrentReading,
                        detail.waterUsage,
                        detail.waterUnitPrice,
                        'm³',
                      ),
                  },
                  { label: 'Phí dịch vụ', amount: detail.serviceFee },
                  ...(detail.otherFeeItems?.length
                    ? detail.otherFeeItems.map((item) => ({
                        label: item.name
                          ? `Phụ phí khác (${item.name})`
                          : 'Phụ phí khác',
                        amount: item.amount,
                      }))
                    : [{ label: 'Phụ phí khác', amount: detail.otherFee }]),
                ].map((item, index) => (
                  <div key={`${item.label}-${index}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span>
                      <span className="text-ink-muted block text-[13px]">{item.label}</span>
                      {item.hint ? (
                        <span className="text-ink-muted block text-[11px] tabular-nums">
                          {item.hint}
                        </span>
                      ) : null}
                    </span>
                    <span className="tabular-nums">{formatMoney(item.amount)}</span>
                  </div>
                ))}
                <div className="bg-surface-alt/60 flex items-center justify-between px-4 py-3">
                  <span className="font-semibold">Tổng cộng</span>
                  <span className="text-brand text-lg font-bold tabular-nums">
                    {formatMoney(detail.total)}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border-line rounded-xl border px-3.5 py-3">
                  <p className="text-ink-muted text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Trạng thái
                  </p>
                  <div className="mt-1.5">
                    <Badge tone={INVOICE_STATUS[detail.status].tone}>
                      {INVOICE_STATUS[detail.status].label}
                    </Badge>
                  </div>
                  {detail.unconfirmedReading &&
                  detail.status !== 'Void' &&
                  detail.status !== 'Paid' ? (
                    <p className="text-warn mt-2 text-xs">
                      Chỉ số điện nước chưa được người thuê xác nhận.
                    </p>
                  ) : null}
                  {detail.unconfirmedInvoice &&
                  detail.status !== 'Void' &&
                  detail.status !== 'Paid' ? (
                    <p className="text-warn mt-1 text-xs">
                      Hóa đơn tự phát hành sau 72 giờ chờ người thuê xác nhận.
                    </p>
                  ) : null}
                  <p className="text-ink-muted mt-2 text-xs tabular-nums">
                    Phát hành {formatDate(detail.createdAt)}
                    {detail.paidAt ? ` · thu ${formatDate(detail.paidAt)}` : ''}
                  </p>
                </div>

                <div className="border-line rounded-xl border px-3.5 py-3">
                  <p className="text-ink-muted text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Ghi chú cho người thuê
                  </p>
                  <p className="text-ink-soft mt-1.5 text-[13px] whitespace-pre-line">
                    {detail.note || 'Không có ghi chú.'}
                  </p>
                </div>
              </div>

              <div className="border-line rounded-xl border p-3">
                <p className="text-ink-muted mb-2 text-[11px] font-semibold tracking-[0.06em] uppercase">
                  QR / minh chứng thanh toán
                </p>
                {detail.paymentProofUrl ? (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setProofOpen(true)}
                      className="cursor-zoom-in border-0 bg-transparent p-0 text-left"
                      aria-label="Xem ảnh minh chứng thanh toán"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={assetUrl(detail.paymentProofUrl)}
                        alt="QR hoặc minh chứng thanh toán"
                        className="max-h-72 rounded-lg border object-contain"
                      />
                    </button>
                    <a
                      href={assetUrl(detail.paymentProofUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand text-xs underline"
                    >
                      Mở ảnh minh chứng trong tab mới
                    </a>
                  </div>
                ) : (
                  <div className="border-line text-ink-muted grid min-h-28 place-items-center rounded-lg border border-dashed px-4 text-center text-xs">
                    Chưa có ảnh QR hoặc minh chứng chuyển khoản cho hóa đơn này.
                  </div>
                )}
              </div>

              {detail.paymentProofAmount != null ||
              detail.paymentProofTransferredAt ||
              detail.paymentProofTransactionCode ||
              detail.paymentProofNote ? (
                <div className="border-line rounded-xl border px-3.5 py-3 text-[12.5px]">
                  <p className="text-ink-muted mb-2 text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Thông tin chuyển khoản
                  </p>
                  <div className="flex flex-col gap-2">
                    {detail.paymentProofAmount != null ? (
                      <p>Số tiền: <strong>{formatMoney(detail.paymentProofAmount)}</strong></p>
                    ) : null}
                    {detail.paymentProofTransferredAt ? (
                      <p>Thời gian: {formatDateTime(detail.paymentProofTransferredAt)}</p>
                    ) : null}
                    {detail.paymentProofTransactionCode ? (
                      <p>Mã giao dịch: {detail.paymentProofTransactionCode}</p>
                    ) : null}
                    {detail.paymentProofNote ? (
                      <p className="whitespace-pre-line">Ghi chú: {detail.paymentProofNote}</p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {detail.status === 'Disputed' ? (
                <div className="border-warn/30 bg-warn-soft/40 rounded-xl border px-3.5 py-3">
                  <p className="text-warn text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Lý do người thuê phản hồi
                  </p>
                  <p className="text-ink-soft mt-1 text-[13px] whitespace-pre-line">
                    {detail.disputeReason || 'Người thuê chưa ghi lý do cụ thể.'}
                  </p>
                  <label className="mt-3 flex flex-col gap-1.5">
                    <span className="text-ink-soft text-xs font-semibold">
                      Phản hồi của chủ trọ
                    </span>
                    <Textarea
                      rows={3}
                      value={disputeResponse}
                      onChange={(event) => setDisputeResponse(event.target.value)}
                      placeholder="Giải thích cách tính hoặc hướng xử lý để người thuê xác nhận lại…"
                      disabled={actionBusy}
                    />
                  </label>
                  <div className="mt-2 flex justify-end">
                    <Button
                      onClick={() => void respondToDispute()}
                      disabled={actionBusy || !disputeResponse.trim()}
                    >
                      Gửi phản hồi cho người thuê
                    </Button>
                  </div>
                </div>
              ) : null}

              {detail.ownerDisputeResponse ? (
                <div className="border-info/30 bg-info-soft/50 rounded-xl border px-3.5 py-3">
                  <p className="text-info text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Phản hồi đã gửi cho người thuê
                  </p>
                  <p className="text-ink-soft mt-1 text-[13px] whitespace-pre-line">
                    {detail.ownerDisputeResponse}
                  </p>
                  {detail.disputeRespondedAt ? (
                    <p className="text-ink-muted mt-1.5 text-[11px]">
                      Gửi lúc {formatDate(detail.disputeRespondedAt)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {detail.status !== 'Paid' && detail.status !== 'Void' ? (
                <div className="border-line rounded-xl border px-3.5 py-3">
                  <p className="text-ink-muted text-[11px] font-semibold tracking-[0.06em] uppercase">
                    Gia hạn hạn thanh toán
                  </p>
                  <p className="text-ink-muted mt-1 text-xs">
                    Hạn hiện tại: <strong className="text-ink">{formatDateOnly(detail.dueDate)}</strong>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="90"
                      value={extendDays}
                      onChange={(event) => setExtendDays(event.target.value)}
                      aria-label="Số ngày gia hạn"
                      placeholder="VD: 7"
                      className="w-28"
                      disabled={actionBusy}
                    />
                    <span className="text-ink-muted text-xs">ngày</span>
                    <Button
                      variant="ghost"
                      onClick={() => void extendDueDate()}
                      disabled={actionBusy || !extendDays || Number(extendDays) < 1}
                    >
                      Gia hạn
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="ghost"
                  disabled={actionBusy}
                  onClick={() => {
                    void downloadAuthenticated(
                      `/api/invoices/${detail.id}/pdf`,
                      `hoa-don-${detail.id}.pdf`,
                    ).catch((downloadError) => {
                      setActionError(downloadError);
                      notify.error(messageOf(downloadError));
                    });
                  }}
                >
                  Tải hóa đơn PDF
                </Button>
                {canConfirmPayment &&
                (detail.status === 'Issued' ||
                  detail.status === 'PaymentSubmitted' ||
                  detail.status === 'Overdue') ? (
                  <Button
                    onClick={() =>
                      setPendingAction({ invoice: detail, action: 'confirm-payment' })
                    }
                    disabled={actionBusy}
                    icon={<CheckCircle2Icon className="size-4" />}
                  >
                    Xác nhận đã thu
                  </Button>
                ) : null}
                {canCreate &&
                (detail.status === 'PendingRenterConfirmation' ||
                  detail.status === 'Disputed') ? (
                  <Button
                    variant="edit"
                    onClick={() => openEditInvoice(detail)}
                    disabled={actionBusy}
                    icon={<PencilIcon className="size-4" />}
                  >
                    Sửa hóa đơn
                  </Button>
                ) : null}
                {canCreate && detail.status !== 'Paid' && detail.status !== 'Void' ? (
                  <Button
                    variant="danger"
                    onClick={() => setPendingAction({ invoice: detail, action: 'void' })}
                    disabled={actionBusy}
                    icon={<BanIcon className="size-4" />}
                  >
                    Hủy hóa đơn
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editInvoice)}
        onOpenChange={(open) => (!open ? setEditInvoice(null) : undefined)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Sửa hóa đơn {editInvoice?.roomCode}</DialogTitle>
            <DialogDescription>
              Kỳ {editInvoice?.periodMonth}/{editInvoice?.periodYear}. Sau khi sửa, hóa đơn quay về
              trạng thái chờ người thuê xác nhận. Hóa đơn đã thanh toán không thể sửa.
            </DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-1" onSubmit={saveInvoiceEdit} noValidate>
            <fieldset disabled={editBusy} className="contents">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="edit-invoice-rent" label="Tiền phòng (VND)" required>
                <MoneyInput
                  id="edit-invoice-rent"
                  value={editRoomRent}
                  onChange={setEditRoomRent}
                  disabled={editBusy}
                />
              </Field>
              <Field id="edit-invoice-due" label="Hạn thanh toán" required>
                <DateInput
                  id="edit-invoice-due"
                  value={editDueDate}
                  onChange={(event) => setEditDueDate(event.target.value)}
                  disabled={editBusy}
                />
              </Field>
              <div className="border-line bg-surface-alt/50 rounded-xl border p-3.5 sm:col-span-2">
                <p className="text-ink-soft text-[13px] font-semibold">
                  Chỉ số điện nước & đơn giá
                </p>
                <p className="text-ink-muted mt-0.5 text-xs">
                  Tiền điện và tiền nước được tính tự động từ chênh lệch chỉ số và đơn giá.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Field id="edit-invoice-electricity-previous" label="Điện trước (kWh)">
                    <Input
                      id="edit-invoice-electricity-previous"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={editElectricityPrevious}
                      onChange={(event) => setEditElectricityPrevious(event.target.value)}
                      disabled={editBusy}
                    />
                  </Field>
                  <Field id="edit-invoice-electricity-current" label="Điện hiện tại (kWh)">
                    <Input
                      id="edit-invoice-electricity-current"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={editElectricityCurrent}
                      onChange={(event) => setEditElectricityCurrent(event.target.value)}
                      disabled={editBusy}
                    />
                  </Field>
                  <Field id="edit-invoice-electricity-price" label="Đơn giá điện (VND/kWh)">
                    <MoneyInput
                      id="edit-invoice-electricity-price"
                      value={editElectricityUnitPrice}
                      onChange={setEditElectricityUnitPrice}
                      disabled={editBusy}
                    />
                  </Field>
                  <Field id="edit-invoice-water-previous" label="Nước trước (m³)">
                    <Input
                      id="edit-invoice-water-previous"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={editWaterPrevious}
                      onChange={(event) => setEditWaterPrevious(event.target.value)}
                      disabled={editBusy}
                    />
                  </Field>
                  <Field id="edit-invoice-water-current" label="Nước hiện tại (m³)">
                    <Input
                      id="edit-invoice-water-current"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={editWaterCurrent}
                      onChange={(event) => setEditWaterCurrent(event.target.value)}
                      disabled={editBusy}
                    />
                  </Field>
                  <Field id="edit-invoice-water-price" label="Đơn giá nước (VND/m³)">
                    <MoneyInput
                      id="edit-invoice-water-price"
                      value={editWaterUnitPrice}
                      onChange={setEditWaterUnitPrice}
                      disabled={editBusy}
                    />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12.5px]">
                  <span>
                    Điện tiêu thụ: <strong className="tabular-nums">{formatNumber(editElectricityUsage)} kWh</strong>
                    {' · '}
                    <strong className="tabular-nums">{formatMoney(editElectricityAmount)}</strong>
                  </span>
                  <span>
                    Nước tiêu thụ: <strong className="tabular-nums">{formatNumber(editWaterUsage)} m³</strong>
                    {' · '}
                    <strong className="tabular-nums">{formatMoney(editWaterAmount)}</strong>
                  </span>
                </div>
              </div>
              <Field id="edit-invoice-service" label="Phí dịch vụ (VND)">
                <MoneyInput
                  id="edit-invoice-service"
                  value={editServiceFee}
                  onChange={setEditServiceFee}
                  disabled={editBusy}
                />
              </Field>
              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-ink-soft text-[13px] font-semibold">Phụ phí khác</span>
                  <Button
                    type="button"
                    variant="ghost"
                    icon={<PlusIcon />}
                    onClick={() => setEditOtherFees([...editOtherFees, { name: '', amount: '' }])}
                    disabled={editBusy}
                  >
                    Thêm phụ phí
                  </Button>
                </div>
                {editOtherFees.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {editOtherFees.map((fee, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto]"
                      >
                        <Input
                          value={fee.name}
                          onChange={(event) =>
                            setEditOtherFees(
                              editOtherFees.map((item, itemIndex) =>
                                itemIndex === index
                                  ? { ...item, name: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Tên phụ phí"
                          aria-label={`Tên phụ phí ${index + 1}`}
                          disabled={editBusy}
                        />
                        <MoneyInput
                          value={fee.amount}
                          onChange={(amount) =>
                            setEditOtherFees(
                              editOtherFees.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, amount } : item,
                              ),
                            )
                          }
                          placeholder="0"
                          aria-label={`Số tiền phụ phí ${index + 1}`}
                          disabled={editBusy}
                        />
                        <button
                          type="button"
                          aria-label={`Xóa phụ phí ${index + 1}`}
                          onClick={() =>
                            setEditOtherFees(
                              editOtherFees.filter((_, itemIndex) => itemIndex !== index),
                            )
                          }
                          disabled={editBusy}
                          className="border-danger/25 bg-danger-soft text-danger hover:bg-danger/15 inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border disabled:opacity-50"
                        >
                          <Trash2Icon className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
              <Field id="edit-invoice-note" label="Ghi chú" className="sm:col-span-2">
                <Textarea
                  id="edit-invoice-note"
                  rows={3}
                  value={editNote}
                  onChange={(event) => setEditNote(event.target.value)}
                  disabled={editBusy}
                />
              </Field>
            </div>
            <FormError
              error={editError}
              labels={{
                RoomRent: 'Tiền phòng',
                ElectricityPreviousReading: 'Điện trước',
                ElectricityCurrentReading: 'Điện hiện tại',
                WaterPreviousReading: 'Nước trước',
                WaterCurrentReading: 'Nước hiện tại',
                ElectricityUnitPrice: 'Đơn giá điện',
                WaterUnitPrice: 'Đơn giá nước',
                Electricity: 'Tiền điện',
                Water: 'Tiền nước',
                ServiceFee: 'Phí dịch vụ',
                DueDate: 'Hạn thanh toán',
                OtherFees: 'Phụ phí khác',
                Note: 'Ghi chú',
              }}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" type="button" onClick={() => setEditInvoice(null)} disabled={editBusy}>
                Hủy
              </Button>
              <Button type="submit" loading={editBusy} disabled={!editDueDate}>
                Lưu thay đổi
              </Button>
            </div>
            </fieldset>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingAction?.action === 'void' ? 'Hủy hóa đơn này?' : 'Xác nhận đã thu tiền?'}
            </DialogTitle>
            <DialogDescription>
              {pendingAction?.action === 'void'
                ? 'Hóa đơn sẽ chuyển sang trạng thái Đã hủy và không thể thu tiền. Thao tác này không hoàn tác được.'
                : 'Chỉ xác nhận khi bạn đã nhận đủ tiền. Hóa đơn sẽ chuyển sang trạng thái Đã thanh toán.'}
            </DialogDescription>
          </DialogHeader>

          {pendingAction ? (
            <div className="border-line bg-surface-alt/60 rounded-xl border px-3.5 py-3 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">{pendingAction.invoice.roomCode}</span>
                <span className="text-ink-muted tabular-nums">
                  Kỳ {pendingAction.invoice.periodMonth}/{pendingAction.invoice.periodYear}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3">
                <span className="text-ink-muted">{pendingAction.invoice.renterFullName}</span>
                <strong className="tabular-nums">{formatMoney(pendingAction.invoice.total)}</strong>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPendingAction(null)} disabled={actionBusy}>
              Để sau
            </Button>
            <Button
              variant={pendingAction?.action === 'void' ? 'danger' : 'primary'}
              onClick={() => void confirmPendingAction()}
              disabled={actionBusy}
            >
              {actionBusy
                ? 'Đang xử lý…'
                : pendingAction?.action === 'void'
                  ? 'Hủy hóa đơn'
                  : 'Xác nhận đã thu'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ImageLightbox
        images={detail?.paymentProofUrl ? [detail.paymentProofUrl] : []}
        open={proofOpen}
        index={0}
        title="Minh chứng thanh toán"
        onOpenChange={setProofOpen}
      />
    </>
  );
}
