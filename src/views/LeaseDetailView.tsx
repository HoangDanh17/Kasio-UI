'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ApiError, api, downloadAuthenticated, fieldError, messageOf } from '@/api/client';
import type {
  ConditionReportResponse,
  CreateOccupantPayload,
  LeaseResponse,
  OccupantResponse,
  OccupantRole,
  RenewLeasePayload,
  RoomResponse,
  UpdateLeaseRenterPayload,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import {
  Badge,
  Button,
  DateInput,
  ErrorNote,
  Field,
  Input,
  Loading,
  MoneyInput,
  PageHeader,
  Section,
  SimpleSelect,
  Textarea,
} from '@/components/ui';
import {
  addMonths,
  formatDateOnly,
  formatDateTime,
  formatMoney,
  isAtLeastAge,
  isValidCitizenId,
  latestBirthDate,
  nextDayInput,
  shortId,
  toDateInput,
} from '@/lib/format';
import { VietnamAddressFields } from '@/components/VietnamAddressFields';
import { FormError } from '@/components/FormError';
import { cn } from '@/lib/utils';
import { INVOICE_STATUS, LEASE_STATUS } from '@/lib/status';
import type { InvoiceStatus } from '@/api/types';
import { notify } from '@/lib/toast';

type Action = 'renew' | 'terminate' | 'cancel';

export function LeaseDetailView({
  leaseId,
  viewer,
}: {
  leaseId: string;
  viewer: 'owner' | 'renter';
}) {
  const { has } = useAuth();
  const [lease, setLease] = useState<LeaseResponse | null>(null);
  const [room, setRoom] = useState<RoomResponse | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [occupants, setOccupants] = useState<OccupantResponse[]>([]);
  const [conditionReports, setConditionReports] = useState<ConditionReportResponse[]>([]);
  const [showOccupantForm, setShowOccupantForm] = useState(false);
  const [occupantFullName, setOccupantFullName] = useState('');
  const [occupantDob, setOccupantDob] = useState('');
  const [occupantRole, setOccupantRole] = useState<OccupantRole>('CoOccupant');
  const [occupantIdNumber, setOccupantIdNumber] = useState('');
  const [occupantPhone, setOccupantPhone] = useState('');
  const [occupantEmail, setOccupantEmail] = useState('');
  const [occupantAddress, setOccupantAddress] = useState('');
  const [occupantWard, setOccupantWard] = useState('');
  const [occupantProvince, setOccupantProvince] = useState('');
  const [occupantGender, setOccupantGender] = useState('0');
  const [occupantGuardianNote, setOccupantGuardianNote] = useState('');
  const [occupantError, setOccupantError] = useState<unknown>(null);
  const [occupantBusy, setOccupantBusy] = useState(false);
  const [editingOccupantId, setEditingOccupantId] = useState<string | null>(null);
  const [repEditing, setRepEditing] = useState(false);
  const [repFullName, setRepFullName] = useState('');
  const [repPhone, setRepPhone] = useState('');
  const [repIdNumber, setRepIdNumber] = useState('');
  const [repDob, setRepDob] = useState('');
  const [repGender, setRepGender] = useState('0');
  const [repAddress, setRepAddress] = useState('');
  const [repWard, setRepWard] = useState('');
  const [repProvince, setRepProvince] = useState('');
  const [repError, setRepError] = useState<unknown>(null);
  const [repBusy, setRepBusy] = useState(false);

  const [endDate, setEndDate] = useState('');
  const [rent, setRent] = useState('');
  const [reason, setReason] = useState('');

  const canRenew = viewer === 'owner' && has('lease.renew');
  const canTerminate = viewer === 'owner' && has('lease.terminate');
  const canCancel = viewer === 'owner' && has('lease.create');

  const load = useCallback(async () => {
    setError(null);

    try {
      const current = await api<LeaseResponse>(`/api/leases/${leaseId}`);
      setLease(current);

      try {
        setOccupants(
          await api<OccupantResponse[]>(`/api/leases/${leaseId}/occupants`),
        );
      } catch {
        setOccupants([]);
      }

      try {
        setConditionReports(
          await api<ConditionReportResponse[]>(`/api/condition-reports?leaseId=${leaseId}`),
        );
      } catch {
        setConditionReports([]);
      }

      if (viewer === 'owner' && has('room.read')) {
        try {
          setRoom(await api<RoomResponse>(`/api/rooms/${current.roomId}`));
        } catch {
          setRoom(null);
        }
      }
    } catch (loadError) {
      setError(loadError);
    }
  }, [has, leaseId, viewer]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!lease) return;

    const params = new URLSearchParams(window.location.search);

    if (params.get('occupant') !== 'new') return;

    if (lease.status === 'Terminated' || lease.status === 'Cancelled') return;

    resetOccupantForm();
    setShowOccupantForm(true);
    params.delete('occupant');
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`,
    );
    const timer = window.setTimeout(() => {
      document
        .getElementById('lease-occupants')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [lease]);

  const fields = actionError instanceof ApiError ? actionError.fields : undefined;
  const occupantFields = occupantError instanceof ApiError ? occupantError.fields : undefined;

  function resetOccupantForm() {
    setEditingOccupantId(null);
    setOccupantFullName('');
    setOccupantDob('');
    setOccupantRole('CoOccupant');
    setOccupantIdNumber('');
    setOccupantPhone('');
    setOccupantEmail('');
    setOccupantAddress('');
    setOccupantWard('');
    setOccupantProvince('');
    setOccupantGender('0');
    setOccupantGuardianNote('');
    setOccupantError(null);
  }

  function openEditOccupant(occupant: OccupantResponse) {
    setEditingOccupantId(occupant.id);
    setOccupantFullName(occupant.fullName);
    setOccupantDob(occupant.dob ? occupant.dob.slice(0, 10) : '');
    setOccupantRole(occupant.role);
    setOccupantIdNumber(occupant.idNumber ?? '');
    setOccupantPhone(occupant.phone ?? '');
    setOccupantEmail(occupant.email ?? '');
    setOccupantAddress(occupant.address ?? '');
    setOccupantWard(occupant.ward ?? '');
    setOccupantProvince(occupant.province ?? '');
    setOccupantGender(String(occupant.gender ?? 0));
    setOccupantGuardianNote(occupant.guardianNote ?? '');
    setOccupantError(null);
    setShowOccupantForm(true);
  }

  async function submitOccupant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (occupantRole !== 'Minor' && !isValidCitizenId(occupantIdNumber)) {
      setOccupantError(new ApiError(400, 'Số CCCD gồm 9 đến 12 chữ số.'));
      return;
    }

    setOccupantBusy(true);
    setOccupantError(null);

    const payload: CreateOccupantPayload = {
      fullName: occupantFullName.trim(),
      dob: occupantDob,
      idNumber: occupantIdNumber.trim() || null,
      phone: occupantPhone.trim() || null,
      email: occupantEmail.trim() || null,
      address: occupantAddress.trim() || null,
      ward: occupantWard.trim() || null,
      province: occupantProvince.trim() || null,
      gender: Number(occupantGender) === 1 ? 1 : 0,
      role: occupantRole,
      guardianNote: occupantRole === 'Minor' ? occupantGuardianNote.trim() : null,
    };

    try {
      const saved = editingOccupantId
        ? await api<OccupantResponse>(`/api/leases/${leaseId}/occupants/${editingOccupantId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await api<OccupantResponse>(`/api/leases/${leaseId}/occupants`, {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      setOccupants((current) =>
        editingOccupantId
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved],
      );
      resetOccupantForm();
      setShowOccupantForm(false);
      if (editingOccupantId) {
        notify.updated('Đã cập nhật người ở cùng', { description: saved.fullName });
      } else {
        notify.created('Đã thêm người ở cùng', { description: saved.fullName });
      }
    } catch (createError) {
      setOccupantError(createError);
      notify.error(messageOf(createError));
    } finally {
      setOccupantBusy(false);
    }
  }

  function openRepEdit() {
    if (!lease) return;
    setRepFullName(lease.renterFullName);
    setRepPhone(lease.renterPhone);
    setRepIdNumber(lease.renterIdNumber ?? '');
    setRepDob(lease.renterDob ? lease.renterDob.slice(0, 10) : '');
    setRepGender(String(lease.renterGender ?? 0));
    setRepAddress(lease.renterAddress);
    setRepWard(lease.renterWard ?? '');
    setRepProvince(lease.renterProvince ?? '');
    setRepError(null);
    setRepEditing(true);
  }

  async function submitRepresentative(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isAtLeastAge(repDob)) {
      setRepError(new ApiError(400, 'Người đại diện phải đủ 18 tuổi trở lên.'));
      return;
    }

    if (!isValidCitizenId(repIdNumber)) {
      setRepError(new ApiError(400, 'Số CCCD gồm 9 đến 12 chữ số.'));
      return;
    }

    setRepBusy(true);
    setRepError(null);

    try {
      await api<LeaseResponse>(`/api/leases/${leaseId}/renter`, {
        method: 'PUT',
        body: JSON.stringify({
          renterFullName: repFullName.trim(),
          renterPhone: repPhone.trim(),
          renterAddress: repAddress.trim(),
          renterWard: repWard.trim(),
          renterProvince: repProvince.trim(),
          renterGender: Number(repGender) === 1 ? 1 : 0,
          renterDob: `${repDob}T00:00:00Z`,
          renterIdNumber: repIdNumber.trim(),
        } satisfies UpdateLeaseRenterPayload),
      });
      notify.updated('Đã cập nhật thông tin người đại diện');
      setRepEditing(false);
      await load();
    } catch (saveError) {
      setRepError(saveError);
      notify.error(messageOf(saveError));
    } finally {
      setRepBusy(false);
    }
  }

  async function downloadLeasePdf() {
    setActionError(null);
    try {
      await downloadAuthenticated(`/api/leases/${leaseId}/pdf`, `hop-dong-${leaseId}.pdf`);
    } catch (downloadError) {
      setActionError(downloadError);
      notify.error(messageOf(downloadError));
    }
  }

  function openAction(next: Action) {
    setAction(next);
    setActionError(null);
    setSavedAt(null);
    setReason('');

    if (next === 'renew' && lease) {
      const end = new Date(`${lease.endDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const baseDate = end.getTime() < today.getTime() ? today : end;
      setEndDate(toDateInput(addMonths(baseDate, 12)));
      setRent(String(lease.rent));
    }
  }

  function closeAction() {
    setAction(null);
    setActionError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!action) {
      return;
    }

    setBusy(true);
    setActionError(null);

    try {
      const body =
        action === 'renew'
          ? JSON.stringify({ endDate, rent: Number(rent), reason } satisfies RenewLeasePayload)
          : JSON.stringify({ reason });

      const updated = await api<LeaseResponse>(`/api/leases/${leaseId}/${action}`, {
        method: 'POST',
        body,
      });

       setLease(updated);
       setAction(null);
       setSavedAt(Date.now());
       notify.updated(
         action === 'renew'
           ? 'Đã gia hạn hợp đồng'
           : action === 'terminate'
             ? 'Đã chấm dứt hợp đồng'
             : 'Đã hủy hợp đồng',
       );
     } catch (submitError) {
       setActionError(submitError);
       notify.error(messageOf(submitError));
     } finally {
      setBusy(false);
    }
  }

  if (!lease) {
    return (
      <>
        {error ? (
          <ErrorNote message={messageOf(error)} onRetry={() => void load()} />
        ) : (
          <Loading label="Đang tải hợp đồng…" />
        )}
      </>
    );
  }

  const displayRoomCode = room?.code ?? lease.roomCode;
  const title = displayRoomCode
    ? `Hợp đồng phòng ${displayRoomCode}`
    : `Hợp đồng ${shortId(lease.id)}`;
  const canRenewNow =
    canRenew && (lease.status === 'Active' || lease.status === 'EndingSoon');
  const canTerminateNow =
    canTerminate && (lease.status === 'Active' || lease.status === 'EndingSoon');
  const canCancelNow =
    canCancel && (lease.status === 'PendingRenterSignature' || lease.status === 'PendingActivation');
  const checkoutReport = conditionReports.find((report) => report.type === 'CheckOut');
  const checkoutReady = checkoutReport?.status === 'Locked';

  return (
    <>
      <PageHeader
        title={title}
        description={
          displayRoomCode
            ? `${lease.propertyName ? `${lease.propertyName} · ` : ''}${displayRoomCode} · ${formatMoney(lease.rent)} · ${lease.billingCycle}`
            : `${lease.billingCycle} · ngày đến hạn ${lease.paymentDueDay}`
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-10 border-rail bg-rail px-4 text-[13.5px] font-semibold text-white hover:bg-[#1a2620] hover:text-white',
              )}
              href={viewer === 'owner' ? '/owner/leases' : '/renter/leases'}
            >
              <ArrowLeftIcon className="size-4" />
              Quay lại
            </Link>
            <Link
              className={buttonVariants({
                variant: 'outline',
                className: 'h-10 px-4 text-[13.5px] font-semibold',
              })}
              href={`${viewer === 'owner' ? '/owner' : '/renter'}/leases/${leaseId}/condition`}
            >
              Biên bản hiện trạng
            </Link>
            <Button variant="ghost" onClick={() => void downloadLeasePdf()}>
              Tải PDF hợp đồng
            </Button>
            {canRenewNow ? (
              <Button variant="create" onClick={() => openAction('renew')}>
                Gia hạn
              </Button>
            ) : null}
            {canCancelNow ? (
              <Button variant="danger" onClick={() => openAction('cancel')}>
                Hủy
              </Button>
            ) : null}
            {canTerminateNow ? (
              <Button variant="danger" onClick={() => openAction('terminate')}>
                Chấm dứt
              </Button>
            ) : null}
          </div>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {action ? (
        <Section
          title={
            action === 'renew'
              ? 'Gia hạn hợp đồng'
              : action === 'terminate'
                ? 'Chấm dứt hợp đồng'
                : 'Hủy hợp đồng'
          }
          description={
            action === 'renew'
              ? 'Gia hạn trên cùng hợp đồng: cập nhật ngày kết thúc và giá thuê, tạo phiên bản mới.'
              : 'Thao tác được ghi vào lịch sử hợp đồng; nội dung đã xác nhận không bị sửa trực tiếp.'
          }
        >
          {action === 'terminate' && !checkoutReady ? (
            <div className="border-warn/30 bg-warn-soft/40 mb-3 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed">
              <strong className="text-warn block">Chưa thể chấm dứt hợp đồng</strong>
              <span className="text-ink-soft">
                {checkoutReport
                  ? 'Biên bản check-out đang chờ người thuê xác nhận hoặc chưa đủ 72 giờ để chốt. '
                  : 'Cần lập biên bản check-out trước khi chấm dứt hợp đồng. '}
                <Link
                  className="text-brand font-semibold underline underline-offset-[3px]"
                  href={`/owner/leases/${leaseId}/condition`}
                >
                  Mở biên bản hiện trạng
                </Link>{' '}
                để hoàn tất.
              </span>
            </div>
          ) : null}
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <fieldset disabled={busy} className="contents">
            {action === 'renew' ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Field
                  id="renew-end"
                  label="Ngày kết thúc mới"
                  required
                  error={fieldError(fields, 'EndDate')}
                >
                  <DateInput
                    id="renew-end"
                    value={endDate}
                    min={lease?.endDate ? nextDayInput(lease.endDate) : undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                  />
                </Field>

                <Field id="renew-rent" label="Giá thuê mới (VND)" required error={fieldError(fields, 'Rent')}>
                  <MoneyInput
                    id="renew-rent"
                    value={rent}
                    onChange={setRent}
                    placeholder="3.500.000"
                  />
                </Field>

                <Field
                  id="renew-reason"
                  label="Lý do / ghi chú"
                  error={fieldError(fields, 'Reason')}
                  className="lg:col-span-2"
                >
                  <Textarea
                    id="renew-reason"
                    rows={3}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Thỏa thuận gia hạn với người thuê…"
                  />
                </Field>
              </div>
            ) : (
              <Field id="action-reason" label="Lý do" error={fieldError(fields, 'Reason')}>
                <Textarea
                  id="action-reason"
                  rows={3}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder={
                    action === 'terminate'
                      ? 'Lý do trả phòng / chấm dứt…'
                      : 'Lý do hủy hợp đồng…'
                  }
                />
              </Field>
            )}

            <FormError
              error={actionError}
              labels={{
                EndDate: 'Ngày kết thúc mới',
                Rent: 'Giá thuê mới',
                Reason: 'Lý do',
              }}
            />

            <div className="flex items-center gap-4 pt-1.5">
              <Button
                type="submit"
                loading={busy}
                disabled={action === 'terminate' && !checkoutReady}
              >
                Xác nhận
              </Button>
              <Button variant="ghost" type="button" onClick={closeAction} disabled={busy}>
                Hủy thao tác
              </Button>
            </div>
            </fieldset>
          </form>
        </Section>
      ) : null}

      {lease.status === 'PendingActivation' ? (
        <Section
          title="Tiến độ nhận phòng"
          description="Hợp đồng chỉ có hiệu lực sau khi hoàn tất cả hai bước: xác nhận biên bản hiện trạng check-in và thanh toán kỳ đầu (1 tháng tiền thuê + tiền cọc)."
        >
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            <li className="border-line rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[13.5px]">Bước 1 · Biên bản hiện trạng check-in</strong>
                  <p className="text-ink-muted mt-1 text-xs">
                    {viewer === 'renter'
                      ? 'Kiểm tra tình trạng phòng, thiết bị và xác nhận biên bản check-in trước khi thanh toán.'
                      : 'Lập và gửi biên bản check-in để người thuê xác nhận.'}
                  </p>
                </div>
                <Badge
                  tone={
                    lease.checkInStatus === 'Locked'
                      ? 'ok'
                      : lease.checkInStatus === 'Disputed'
                        ? 'danger'
                        : lease.checkInStatus
                          ? 'warn'
                          : 'off'
                  }
                >
                  {lease.checkInStatus === 'Locked'
                    ? 'Đã xác nhận'
                    : lease.checkInStatus === 'PendingRenter'
                      ? viewer === 'renter'
                        ? 'Chờ bạn xác nhận'
                        : 'Chờ người thuê xác nhận'
                      : lease.checkInStatus === 'Disputed'
                        ? 'Có phản hồi'
                        : lease.checkInStatus === 'Draft'
                          ? 'Đang soạn'
                          : 'Chưa lập'}
                </Badge>
              </div>
              <div className="mt-2.5">
                <Link
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                  href={`${viewer === 'owner' ? '/owner' : '/renter'}/leases/${leaseId}/condition`}
                >
                  {viewer === 'renter' ? 'Mở biên bản check-in' : 'Quản lý biên bản check-in'}
                </Link>
              </div>
            </li>

            <li className="border-line rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[13.5px]">Bước 2 · Thanh toán kỳ đầu</strong>
                  <p className="text-ink-muted mt-1 text-xs">
                    1 tháng tiền thuê ({formatMoney(lease.rent)}) + tiền cọc ({formatMoney(lease.deposit)}).
                    {lease.checkInStatus !== 'Locked'
                      ? ' Chỉ có thể thanh toán sau khi biên bản check-in đã được xác nhận.'
                      : ''}
                  </p>
                </div>
                <Badge
                  tone={
                    lease.initialInvoiceStatus === 'Paid'
                      ? 'ok'
                      : lease.initialInvoiceId
                        ? 'warn'
                        : 'off'
                  }
                >
                  {lease.initialInvoiceStatus
                    ? INVOICE_STATUS[lease.initialInvoiceStatus as InvoiceStatus]?.label ??
                      lease.initialInvoiceStatus
                    : 'Chưa phát hành'}
                </Badge>
              </div>
              <div className="mt-2.5">
                <Link
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                  href={viewer === 'renter' ? '/renter/invoices' : '/owner/invoices'}
                >
                  {viewer === 'renter' ? 'Mở hóa đơn thanh toán' : 'Xem hóa đơn'}
                </Link>
              </div>
            </li>
          </ol>
          <p className="text-ink-muted mt-3 text-xs">
            Khi cả hai bước hoàn tất, hệ thống tự động chuyển hợp đồng sang “Đang hiệu lực” và phòng
            được ghi nhận đang thuê.
          </p>
        </Section>
      ) : null}

      <div id="lease-occupants">
      <Section
        title="Người ở cùng"
        description={
          occupants.length > 0
            ? `${occupants.length} người ở${lease.status === 'Terminated' || lease.status === 'Cancelled' ? ' (đã lưu trữ)' : ''}.`
            : 'Chưa có người ở cùng được ghi nhận.'
        }
        actions={
          lease.status !== 'Terminated' && lease.status !== 'Cancelled' ? (
            <Button
              variant={showOccupantForm ? 'ghost' : 'primary'}
              onClick={() => {
                if (showOccupantForm) {
                  resetOccupantForm();
                  setShowOccupantForm(false);
                } else {
                  resetOccupantForm();
                  setShowOccupantForm(true);
                }
              }}
            >
              {showOccupantForm ? 'Đóng form' : 'Thêm người ở cùng'}
            </Button>
          ) : null
        }
      >
        {showOccupantForm ? (
          <form className="mb-4 flex flex-col gap-1 border-line rounded-xl border p-3.5" onSubmit={submitOccupant} noValidate>
            <fieldset disabled={occupantBusy} className="contents">
            <p className="text-ink-soft mb-2 text-[13px] font-semibold">
              {editingOccupantId ? 'Sửa thông tin người ở cùng' : 'Thêm người ở cùng'}
            </p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field id="occupant-name" label="Họ và tên" required error={fieldError(occupantFields, 'FullName')}>
                <Input id="occupant-name" value={occupantFullName} onChange={(event) => setOccupantFullName(event.target.value)} placeholder="Nguyễn Văn B" />
              </Field>
              <Field id="occupant-dob" label="Ngày sinh" required error={fieldError(occupantFields, 'Dob')}>
                <DateInput id="occupant-dob" value={occupantDob} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setOccupantDob(event.target.value)} />
              </Field>
              <Field id="occupant-role" label="Vai trò" required error={fieldError(occupantFields, 'Role')}>
                <SimpleSelect
                  id="occupant-role"
                  value={occupantRole}
                  onValueChange={(value) => setOccupantRole(value as OccupantRole)}
                  options={[
                    { value: 'CoOccupant', label: 'Người ở cùng' },
                    { value: 'Minor', label: 'Người chưa thành niên' },
                  ]}
                  disabled={Boolean(editingOccupantId)}
                />
              </Field>
              <Field id="occupant-phone" label="Số điện thoại" error={fieldError(occupantFields, 'Phone')}>
                <Input id="occupant-phone" inputMode="tel" value={occupantPhone} onChange={(event) => setOccupantPhone(event.target.value)} placeholder="09..." />
              </Field>
              <Field
                id="occupant-id"
                label="Số CCCD"
                hint="Gồm 9 đến 12 chữ số."
                required={occupantRole !== 'Minor'}
                error={fieldError(occupantFields, 'IdNumber')}
              >
                <Input
                  id="occupant-id"
                  inputMode="numeric"
                  maxLength={12}
                  value={occupantIdNumber}
                  onChange={(event) =>
                    setOccupantIdNumber(event.target.value.replace(/\D/g, '').slice(0, 12))
                  }
                  placeholder="079123456789"
                />
              </Field>
              <Field id="occupant-email" label="Email" error={fieldError(occupantFields, 'Email')}>
                <Input id="occupant-email" type="email" value={occupantEmail} onChange={(event) => setOccupantEmail(event.target.value)} placeholder="nguoio@example.com" />
              </Field>
              <Field id="occupant-gender" label="Giới tính" required error={fieldError(occupantFields, 'Gender')}>
                <SimpleSelect
                  id="occupant-gender"
                  value={occupantGender}
                  onValueChange={setOccupantGender}
                  options={[
                    { value: '0', label: 'Nam' },
                    { value: '1', label: 'Nữ' },
                  ]}
                />
              </Field>
              <Field
                id="occupant-address"
                label="Địa chỉ (số nhà, đường)"
                error={fieldError(occupantFields, 'Address')}
              >
                <Input id="occupant-address" value={occupantAddress} onChange={(event) => setOccupantAddress(event.target.value)} placeholder="12 Lê Lợi" />
              </Field>
              <div className="lg:col-span-2">
                <VietnamAddressFields
                  idPrefix="occupant-address"
                  province={occupantProvince}
                  ward={occupantWard}
                  required={false}
                  onChange={(patch) => {
                    if (patch.province !== undefined) {
                      setOccupantProvince(patch.province);
                      setOccupantWard('');
                    }
                    if (patch.ward !== undefined) setOccupantWard(patch.ward);
                  }}
                />
              </div>
              {occupantRole === 'Minor' ? (
                <Field id="occupant-guardian" label="Người giám hộ / ghi chú" required error={fieldError(occupantFields, 'GuardianNote')} className="lg:col-span-2">
                  <Textarea id="occupant-guardian" rows={2} value={occupantGuardianNote} onChange={(event) => setOccupantGuardianNote(event.target.value)} placeholder="Họ tên và liên hệ người giám hộ…" />
                </Field>
              ) : null}
            </div>
            <FormError
              error={occupantError}
              labels={{
                FullName: 'Họ tên',
                Dob: 'Ngày sinh',
                Role: 'Vai trò',
                Phone: 'Số điện thoại',
                IdNumber: 'Số CCCD',
                Email: 'Email',
                Address: 'Địa chỉ',
                Ward: 'Phường / xã',
                Province: 'Tỉnh / thành phố',
                Gender: 'Giới tính',
                GuardianNote: 'Người giám hộ',
                InvalidFullName: 'Họ tên',
                InvalidDob: 'Ngày sinh',
                InvalidIdNumber: 'Số CCCD',
                InvalidPhone: 'Số điện thoại',
                InvalidRole: 'Vai trò',
                MinorRoleRequired: 'Vai trò',
                AdultRoleRequired: 'Vai trò',
                InvalidGuardianNote: 'Người giám hộ',
                DuplicateRepresentative: 'Người đại diện',
                LeaseClosed: 'Hợp đồng',
              }}
            />
            <div className="flex items-center gap-3 pt-1.5">
              <Button
                type="submit"
                loading={occupantBusy}
                disabled={
                  !occupantFullName.trim() ||
                  !occupantDob ||
                  (occupantRole !== 'Minor' && !isValidCitizenId(occupantIdNumber)) ||
                  (occupantRole === 'Minor' && !occupantGuardianNote.trim())
                }
              >
                Lưu người ở cùng
              </Button>
              <Button variant="ghost" type="button" onClick={() => { setShowOccupantForm(false); resetOccupantForm(); }} disabled={occupantBusy}>
                Hủy
              </Button>
            </div>
            </fieldset>
          </form>
        ) : null}

        {occupants.length === 0 ? (
          <p className="text-ink-muted text-[13px]">Chưa có người ở cùng. Người thuê đại diện hoặc chủ trọ có thể thêm người ở cùng.</p>
        ) : (
          <ul className="border-line divide-line divide-y border-t">
            {occupants.map((occupant) => (
              <li key={occupant.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <strong>{occupant.fullName}</strong>
                  <span className="text-ink-muted ml-2 text-xs">
                    {occupant.role === 'Representative'
                      ? 'Người đại diện'
                      : occupant.role === 'Minor'
                        ? 'Người chưa thành niên'
                        : 'Người ở cùng'}
                  </span>
                  <span className="text-ink-muted mt-1 block text-xs">
                    {occupant.gender === 1 ? 'Nữ' : 'Nam'} · Sinh {formatDateOnly(occupant.dob)}
                    {occupant.phone ? ` · ${occupant.phone}` : ''}
                    {occupant.email ? ` · ${occupant.email}` : ''}
                  </span>
                  <span className="text-ink-muted mt-1 block text-xs">
                    {occupant.idNumber ? `CCCD ${occupant.idNumber}` : 'Chưa có CCCD'}
                    {occupant.address
                      ? ` · ${[occupant.address, occupant.ward, occupant.province]
                          .filter(Boolean)
                          .join(', ')}`
                      : ''}
                  </span>
                  {occupant.guardianNote ? (
                    <span className="text-ink-muted mt-1 block text-xs">Người giám hộ: {occupant.guardianNote}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {occupant.role === 'Representative'
                    ? viewer === 'owner' &&
                      lease.status !== 'Terminated' &&
                      lease.status !== 'Cancelled' && (
                        <Button
                          variant="ghost"
                          className="h-8 px-2.5 text-xs"
                          onClick={openRepEdit}
                        >
                          Sửa người đại diện
                        </Button>
                      )
                    : occupant.documentStatus === 'Active' &&
                      lease.status !== 'Terminated' &&
                      lease.status !== 'Cancelled' && (
                        <Button
                          variant="ghost"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => openEditOccupant(occupant)}
                        >
                          Sửa người ở cùng
                        </Button>
                      )}
                  {occupant.documentStatus === 'Archived' ? <Badge tone="off">Đã lưu trữ</Badge> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
      </div>

      <Section
        title="Thông tin hợp đồng"
        actions={
          viewer === 'owner' &&
          lease.status !== 'Terminated' &&
          lease.status !== 'Cancelled' ? (
            <Button
              variant={repEditing ? 'ghost' : 'primary'}
              onClick={() => (repEditing ? setRepEditing(false) : openRepEdit())}
            >
              {repEditing ? 'Đóng form' : 'Sửa thông tin người đại diện'}
            </Button>
          ) : null
        }
      >
        {repEditing ? (
          <form
            className="border-line mb-4 flex flex-col gap-1 rounded-xl border p-3.5"
            onSubmit={submitRepresentative}
            noValidate
          >
            <fieldset disabled={repBusy} className="contents">
            <p className="text-ink-soft mb-2 text-[13px] font-semibold">
              Sửa thông tin người đại diện
            </p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field id="rep-full-name" label="Họ và tên" required>
                <Input
                  id="rep-full-name"
                  value={repFullName}
                  onChange={(event) => setRepFullName(event.target.value)}
                />
              </Field>
              <Field id="rep-phone" label="Số điện thoại" required>
                <Input
                  id="rep-phone"
                  inputMode="tel"
                  value={repPhone}
                  onChange={(event) => setRepPhone(event.target.value)}
                />
              </Field>
              <Field id="rep-id-number" label="Số CCCD" hint="Gồm 9 đến 12 chữ số." required>
                <Input
                  id="rep-id-number"
                  inputMode="numeric"
                  maxLength={12}
                  value={repIdNumber}
                  onChange={(event) =>
                    setRepIdNumber(event.target.value.replace(/\D/g, '').slice(0, 12))
                  }
                />
              </Field>
              <Field id="rep-dob" label="Ngày sinh" hint="Phải đủ 18 tuổi trở lên." required>
                <DateInput
                  id="rep-dob"
                  value={repDob}
                  max={latestBirthDate()}
                  onChange={(event) => setRepDob(event.target.value)}
                />
              </Field>
              <Field id="rep-gender" label="Giới tính" required>
                <SimpleSelect
                  id="rep-gender"
                  value={repGender}
                  onValueChange={setRepGender}
                  options={[
                    { value: '0', label: 'Nam' },
                    { value: '1', label: 'Nữ' },
                  ]}
                />
              </Field>
              <Field id="rep-address" label="Địa chỉ (số nhà, đường)" required>
                <Input
                  id="rep-address"
                  value={repAddress}
                  onChange={(event) => setRepAddress(event.target.value)}
                />
              </Field>
              <div className="lg:col-span-2">
                <VietnamAddressFields
                  idPrefix="rep-address"
                  province={repProvince}
                  ward={repWard}
                  onChange={(patch) => {
                    if (patch.province !== undefined) {
                      setRepProvince(patch.province);
                      setRepWard('');
                    }
                    if (patch.ward !== undefined) setRepWard(patch.ward);
                  }}
                />
              </div>
            </div>
            <FormError
              error={repError}
              labels={{
                RenterFullName: 'Họ và tên',
                RenterPhone: 'Số điện thoại',
                RenterIdNumber: 'Số CCCD',
                RenterDob: 'Ngày sinh',
                RenterAddress: 'Địa chỉ',
                RenterWard: 'Phường / xã',
                RenterProvince: 'Tỉnh / thành phố',
                RenterGender: 'Giới tính',
              }}
            />
            <div className="flex items-center gap-3 pt-1.5">
              <Button type="submit" loading={repBusy}>
                Lưu thông tin
              </Button>
              <Button variant="ghost" type="button" onClick={() => setRepEditing(false)} disabled={repBusy}>
                Hủy
              </Button>
            </div>
            </fieldset>
          </form>
        ) : null}
        <dl className="grid gap-3.5">
          {[
            {
              label: 'Trạng thái',
              value: <Badge tone={LEASE_STATUS[lease.status].tone}>{LEASE_STATUS[lease.status].label}</Badge>,
            },
            {
              label: 'Phòng',
              value: displayRoomCode
                ? `${lease.propertyName ? `${lease.propertyName} · ` : ''}${displayRoomCode}`
                : `Phòng ${shortId(lease.roomId)}`,
            },
            { label: 'Người thuê', value: `${lease.renterFullName} · ${lease.renterEmail}` },
            { label: 'Điện thoại', value: lease.renterPhone },
            { label: 'Số CCCD', value: lease.renterIdNumber ?? '—' },
            { label: 'Giới tính', value: lease.renterGender === 1 ? 'Nữ' : 'Nam' },
            { label: 'Ngày sinh', value: lease.renterDob ? formatDateOnly(lease.renterDob) : '—' },
            {
              label: 'Địa chỉ',
              value:
                [lease.renterAddress, lease.renterWard, lease.renterProvince]
                  .filter(Boolean)
                  .join(', ') || '—',
            },
            {
              label: 'Thời hạn',
              value: `${formatDateOnly(lease.startDate)} → ${formatDateOnly(lease.endDate)}`,
            },
            { label: 'Giá thuê', value: formatMoney(lease.rent) },
            { label: 'Tiền cọc', value: formatMoney(lease.deposit) },
            { label: 'Chu kỳ thanh toán', value: `${lease.billingCycle}, đến hạn ngày ${lease.paymentDueDay}` },
            {
              label: 'Mẫu hợp đồng',
              value: `Phiên bản ${lease.templateVersion} · revision ${lease.currentRevisionNo}`,
            },
            {
              label: 'Người đại diện',
              value: lease.representativeUserId
                ? lease.representativeFullName
                  ? `${lease.representativeFullName}${lease.representativeEmail ? ` · ${lease.representativeEmail}` : ''}`
                  : 'Đã xác nhận'
                : 'Chưa xác nhận',
            },
            { label: 'Tạo lúc', value: formatDateTime(lease.createdAt) },
            { label: 'Cập nhật', value: formatDateTime(lease.updatedAt) },
            ...(lease.handoverAt
              ? [{ label: 'Bàn giao', value: formatDateTime(lease.handoverAt) }]
              : []),
            ...(lease.terminatedAt
              ? [{ label: 'Chấm dứt lúc', value: formatDateTime(lease.terminatedAt) }]
              : []),
            ...(lease.terminationReason
              ? [{ label: 'Lý do chấm dứt', value: lease.terminationReason }]
              : []),
          ].map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 gap-1 lg:grid-cols-[180px_minmax(0,1fr)] lg:items-baseline"
            >
              <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                {row.label}
              </dt>
              <dd className="break-words">{row.value}</dd>
            </div>
          ))}
        </dl>

        {viewer === 'renter' ? (
          <p className="text-ink-muted mt-2 max-w-[70ch] text-xs">
            Xác nhận trên web là xác nhận điện tử, không phải chữ ký số có giá trị pháp lý.
          </p>
        ) : null}
      </Section>
    </>
  );
}
