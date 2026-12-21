'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ApiError, api, downloadAuthenticated, fieldError, messageOf } from '@/api/client';
import type {
  LeasePdfVerification,
  LeaseResponse,
  OccupantResponse,
  OccupantRole,
  RenewLeasePayload,
  RoomResponse,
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
  nextDayInput,
  shortId,
  toDateInput,
} from '@/lib/format';
import { FormError } from '@/components/FormError';
import { cn } from '@/lib/utils';
import { LEASE_STATUS } from '@/lib/status';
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
  const [showOccupantForm, setShowOccupantForm] = useState(false);
  const [occupantFullName, setOccupantFullName] = useState('');
  const [occupantDob, setOccupantDob] = useState('');
  const [occupantRole, setOccupantRole] = useState<OccupantRole>('CoOccupant');
  const [occupantIdNumber, setOccupantIdNumber] = useState('');
  const [occupantPhone, setOccupantPhone] = useState('');
  const [occupantGuardianNote, setOccupantGuardianNote] = useState('');
  const [occupantError, setOccupantError] = useState<unknown>(null);
  const [occupantBusy, setOccupantBusy] = useState(false);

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

  const fields = actionError instanceof ApiError ? actionError.fields : undefined;
  const occupantFields = occupantError instanceof ApiError ? occupantError.fields : undefined;

  function resetOccupantForm() {
    setOccupantFullName('');
    setOccupantDob('');
    setOccupantRole('CoOccupant');
    setOccupantIdNumber('');
    setOccupantPhone('');
    setOccupantGuardianNote('');
    setOccupantError(null);
  }

  async function createOccupant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOccupantBusy(true);
    setOccupantError(null);

    try {
      const created = await api<OccupantResponse>(`/api/leases/${leaseId}/occupants`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: occupantFullName.trim(),
          dob: occupantDob,
          idNumber: occupantIdNumber.trim() || null,
          phone: occupantPhone.trim() || null,
          role: occupantRole,
          guardianNote: occupantRole === 'Minor' ? occupantGuardianNote.trim() : null,
        }),
      });
      setOccupants((current) => [...current, created]);
      resetOccupantForm();
      setShowOccupantForm(false);
      notify.created('Đã thêm người ở', { description: created.fullName });
    } catch (createError) {
      setOccupantError(createError);
      notify.error(messageOf(createError));
    } finally {
      setOccupantBusy(false);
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

  async function verifyLeasePdf() {
    setActionError(null);
    try {
      const result = await api<LeasePdfVerification>(`/api/leases/${leaseId}/pdf/verify`);
      notify.updated(result.hashValid ? 'Hash PDF hợp đồng khớp' : 'Hash PDF hợp đồng không khớp');
    } catch (verifyError) {
      setActionError(verifyError);
      notify.error(messageOf(verifyError));
    }
  }

  function openAction(next: Action) {
    setAction(next);
    setActionError(null);
    setSavedAt(null);
    setReason('');

    if (next === 'renew' && lease) {
      setEndDate(toDateInput(addMonths(new Date(`${lease.endDate}T00:00:00`), 12)));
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
  const canRenewNow = canRenew && (lease.status === 'Active' || lease.status === 'EndingSoon');
  const canTerminateNow =
    canTerminate && (lease.status === 'Active' || lease.status === 'EndingSoon');
  const canCancelNow = canCancel && lease.status === 'PendingRenterSignature';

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
            <Button variant="ghost" onClick={() => void verifyLeasePdf()}>
              Kiểm tra hash PDF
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
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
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
              <Button type="submit" loading={busy}>
                Xác nhận
              </Button>
              <Button variant="ghost" type="button" onClick={closeAction} disabled={busy}>
                Hủy thao tác
              </Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section
        title="Người ở"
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
                setShowOccupantForm((open) => !open);
                if (showOccupantForm) resetOccupantForm();
              }}
            >
              {showOccupantForm ? 'Đóng form' : 'Thêm người ở'}
            </Button>
          ) : null
        }
      >
        {showOccupantForm ? (
          <form className="mb-4 flex flex-col gap-1 border-line rounded-xl border p-3.5" onSubmit={createOccupant} noValidate>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field id="occupant-name" label="Họ tên" required error={fieldError(occupantFields, 'FullName')}>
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
                    { value: 'CoOccupant', label: 'Ở cùng' },
                    { value: 'Minor', label: 'Người chưa thành niên' },
                  ]}
                />
              </Field>
              <Field id="occupant-phone" label="Số điện thoại" error={fieldError(occupantFields, 'Phone')}>
                <Input id="occupant-phone" value={occupantPhone} onChange={(event) => setOccupantPhone(event.target.value)} placeholder="09..." />
              </Field>
              <Field id="occupant-id" label="Số CCCD / giấy tờ" error={fieldError(occupantFields, 'IdNumber')}>
                <Input id="occupant-id" value={occupantIdNumber} onChange={(event) => setOccupantIdNumber(event.target.value)} placeholder="Có thể bỏ trống" />
              </Field>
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
              <Button type="submit" loading={occupantBusy} disabled={!occupantFullName.trim() || !occupantDob || (occupantRole === 'Minor' && !occupantGuardianNote.trim())}>
                Lưu người ở
              </Button>
              <Button variant="ghost" type="button" onClick={() => { setShowOccupantForm(false); resetOccupantForm(); }} disabled={occupantBusy}>
                Hủy
              </Button>
            </div>
          </form>
        ) : null}

        {occupants.length === 0 ? (
          <p className="text-ink-muted text-[13px]">Chưa có người ở. Người thuê đại diện hoặc chủ trọ có thể thêm người ở cùng.</p>
        ) : (
          <ul className="border-line divide-line divide-y border-t">
            {occupants.map((occupant) => (
              <li key={occupant.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <strong>{occupant.fullName}</strong>
                  <span className="text-ink-muted ml-2 text-xs">
                    {occupant.role === 'Representative' ? 'Người đại diện' : occupant.role === 'Minor' ? 'Người chưa thành niên' : 'Ở cùng'}
                  </span>
                  <span className="text-ink-muted mt-1 block text-xs">
                    Sinh {formatDateOnly(occupant.dob)}
                    {occupant.phone ? ` · ${occupant.phone}` : ''}
                    {occupant.idNumber ? ` · CCCD ${occupant.idNumber}` : ''}
                  </span>
                  {occupant.guardianNote ? (
                    <span className="text-ink-muted mt-1 block text-xs">Người giám hộ: {occupant.guardianNote}</span>
                  ) : null}
                </div>
                {occupant.documentStatus === 'Archived' ? <Badge tone="off">Đã lưu trữ</Badge> : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Thông tin hợp đồng">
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
            { label: 'Địa chỉ', value: lease.renterAddress },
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
