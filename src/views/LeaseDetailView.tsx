'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import type { LeaseResponse, RenewLeasePayload, RoomResponse } from '@/api/types';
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
  Textarea,
} from '@/components/ui';
import { formatDateOnly, formatDateTime, formatMoney, shortId } from '@/lib/format';
import { LEASE_STATUS } from '@/lib/status';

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

  function openAction(next: Action) {
    setAction(next);
    setActionError(null);
    setSavedAt(null);
    setReason('');

    if (next === 'renew' && lease) {
      setEndDate(lease.endDate);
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
    } catch (submitError) {
      setActionError(submitError);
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
              className={buttonVariants({
                variant: 'outline',
                className: 'h-10 px-4 text-[13.5px] font-semibold',
              })}
              href={viewer === 'owner' ? '/owner/leases' : '/renter/leases'}
            >
              <ArrowLeftIcon className="size-4" />
              Quay lại
            </Link>
            {canRenewNow ? (
              <Button variant="ghost" onClick={() => openAction('renew')}>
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
      {savedAt ? <p className="text-brand mb-4 text-[13px]">Đã cập nhật hợp đồng.</p> : null}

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
            {actionError ? (
              <ErrorNote
                message={
                  fields && Object.keys(fields).length > 0
                    ? 'Một số trường chưa hợp lệ. Kiểm tra các ô được đánh dấu.'
                    : messageOf(actionError)
                }
              />
            ) : null}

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

            <div className="flex items-center gap-4 pt-1.5">
              <Button type="submit" disabled={busy}>
                {busy ? 'Đang lưu…' : 'Xác nhận'}
              </Button>
              <Button variant="ghost" type="button" onClick={closeAction} disabled={busy}>
                Hủy thao tác
              </Button>
            </div>
          </form>
        </Section>
      ) : null}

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
