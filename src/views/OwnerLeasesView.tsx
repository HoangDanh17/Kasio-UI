'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { EyeIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import { buttonVariants } from '@/components/ui/button';
import type {
  CreateLeasePayload,
  LeaseResponse,
  LeaseStatus,
  LeaseTemplateResponse,
  PagedResponse,
  PropertyResponse,
  RoomResponse,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { FormError } from '@/components/FormError';
import { emptyRenter, renterToPayload, RenterFields, type RenterDraft } from '@/components/RenterFields';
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
} from '@/components/ui';
import {
  addMonths,
  formatDate,
  formatDateOnly,
  formatMoney,
  isAtLeastAge,
  nextDayInput,
  previousDayInput,
  toDateInput,
} from '@/lib/format';
import { notify } from '@/lib/toast';
import { LEASE_STATUS, LEASE_STATUS_OPTIONS } from '@/lib/status';

const BILLING_CYCLES = ['Hàng tháng', 'Hàng quý', 'Nửa năm', 'Hàng năm'];

function FormBlock({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-line rounded-xl border p-4">
      <h3 className="text-ink-soft text-[13px] font-semibold tracking-[0.08em] uppercase">
        {title}
      </h3>
      {description ? <p className="text-ink-muted mt-1 text-xs">{description}</p> : null}
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function OwnerLeasesView() {
  const { has } = useAuth();
  const router = useRouter();
  const [leases, setLeases] = useState<PagedResponse<LeaseResponse> | null>(null);
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [roomIndex, setRoomIndex] = useState<Record<string, RoomResponse>>({});
  const [propertyNames, setPropertyNames] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [showForm, setShowForm] = useState(false);
  const [templates, setTemplates] = useState<LeaseTemplateResponse[] | null>(null);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [propertyId, setPropertyId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [renter, setRenter] = useState<RenterDraft>(emptyRenter);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [billingCycle, setBillingCycle] = useState(BILLING_CYCLES[0]);
  const [paymentDueDay, setPaymentDueDay] = useState('5');
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const canCreate = has('lease.create');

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
      const query = new URLSearchParams({ page: String(page), pageSize: '20' });

      if (status) {
        query.set('status', status);
      }

      if (appliedSearch) {
        query.set('search', appliedSearch);
      }

      const [leasePage, propertyList] = await Promise.all([
        api<PagedResponse<LeaseResponse>>(`/api/leases?${query.toString()}`),
        api<PropertyResponse[]>('/api/properties').catch(() => []),
      ]);

      setLeases(leasePage);
      setProperties(propertyList);

      const roomPages = await Promise.all(
        propertyList.map((property) =>
          api<PagedResponse<RoomResponse>>(
            `/api/properties/${property.id}/rooms?page=1&pageSize=100`,
          ).catch(() => null),
        ),
      );

      const nextRoomIndex: Record<string, RoomResponse> = {};
      const nextPropertyNames: Record<string, string> = {};

      propertyList.forEach((property, index) => {
        nextPropertyNames[property.id] = property.name;

        for (const room of roomPages[index]?.items ?? []) {
          nextRoomIndex[room.id] = room;
        }
      });

      setRoomIndex(nextRoomIndex);
      setPropertyNames(nextPropertyNames);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const fields = formError instanceof ApiError ? formError.fields : undefined;
  const vacantRooms = useMemo(
    () => rooms.filter((room) => room.status === 'Vacant'),
    [rooms],
  );
  const activeProperty =
    properties.find((property) => property.id === propertyId) ?? properties[0] ?? null;

  async function openForm() {
    const today = new Date();

    setShowForm(true);
    setFormError(null);
    setPropertyId(properties[0]?.id ?? '');
    setRoomId('');
    setTemplateId('');
    setRenter(emptyRenter());
    setStartDate(toDateInput(today));
    setEndDate(toDateInput(addMonths(today, 12)));
    setRent('');
    setDeposit('');
    setBillingCycle(BILLING_CYCLES[0]);
    setPaymentDueDay('5');

    try {
      const available = await api<LeaseTemplateResponse[]>('/api/lease-templates/available');
      setTemplates(available);
      setTemplateId(available[0]?.id ?? '');
    } catch (loadError) {
      setTemplates(null);
      setFormError(loadError);
    }

    if (properties[0]) {
      await loadRooms(properties[0].id);
    }
  }

  async function loadRooms(nextPropertyId: string) {
    if (!nextPropertyId) {
      setRooms([]);
      return;
    }

    try {
      const roomPage = await api<PagedResponse<RoomResponse>>(
        `/api/properties/${nextPropertyId}/rooms?page=1&pageSize=100`,
      );
      setRooms(roomPage.items);
    } catch (loadError) {
      setRooms([]);
      setFormError(loadError);
    }
  }

  async function changeProperty(nextPropertyId: string) {
    setPropertyId(nextPropertyId);
    setRoomId('');
    setRent('');
    setDeposit('');
    await loadRooms(nextPropertyId);
  }

  function changeRoom(nextRoomId: string) {
    setRoomId(nextRoomId);
    const room = rooms.find((item) => item.id === nextRoomId);

    if (room) {
      setRent(String(room.rent));
      setDeposit(String(room.deposit));
    }
  }

  function closeForm() {
    setShowForm(false);
    setFormError(null);
    setTemplates(null);
    setRooms([]);
  }

  function applyDuration(months: number) {
    const base = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
    setEndDate(toDateInput(addMonths(base, months)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!startDate || !endDate || endDate <= startDate) {
      setFormError(new ApiError(400, 'Ngày kết thúc phải sau ngày bắt đầu.'));
      return;
    }

    if (!isAtLeastAge(renter.dob)) {
      setFormError(new ApiError(400, 'Người thuê phải đủ 18 tuổi trở lên.'));
      return;
    }

    setBusy(true);
    setFormError(null);

    const payload: CreateLeasePayload = {
      roomId,
      ...renterToPayload(renter),
      templateId,
      startDate,
      endDate,
      rent: Number(rent),
      deposit: Number(deposit),
      billingCycle,
      paymentDueDay: Number(paymentDueDay),
    };

    try {
      const created = await api<LeaseResponse>('/api/leases', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      notify.created('Đã tạo hợp đồng', {
        description: `Đã gửi link xác nhận tới ${renter.email.trim()}.`,
      });
      closeForm();
      router.push(`/owner/leases/${created.id}`);
    } catch (submitError) {
      setFormError(submitError);
    } finally {
      setBusy(false);
    }
  }

  function roomLabel(lease: LeaseResponse): string {
    const room = roomIndex[lease.roomId];

    if (!room) {
      return lease.roomCode
        ? `${lease.propertyName ?? 'Cơ sở'} · ${lease.roomCode}`
        : `Phòng ${lease.roomId.slice(0, 8)}`;
    }

    const propertyName = propertyNames[room.propertyId];
    return propertyName ? `${propertyName} · ${room.code}` : room.code;
  }

  return (
    <>
      <PageHeader
        title="Hợp đồng"
        description="Hợp đồng thuê theo phòng. Tạo từ phòng Trống, chọn mẫu đang áp dụng và gửi link xác nhận cho người thuê."
        actions={
          canCreate ? (
            <Button
              variant={showForm ? 'ghost' : 'primary'}
              icon={showForm ? <CloseIcon /> : <PlusIcon />}
              onClick={() => (showForm ? closeForm() : void openForm())}
            >
              {showForm ? 'Đóng form' : 'Tạo hợp đồng'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {showForm ? (
        <Section
          title="Hợp đồng mới"
          description="Chỉ phòng Trống mới lập được hợp đồng. Người thuê xác nhận qua link gửi tới email bên dưới."
        >
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <FormBlock
              title="Phòng và mẫu hợp đồng"
              description={
                properties.length === 1 && activeProperty
                  ? `Cơ sở ${activeProperty.name}. Chỉ phòng Trống mới lập được hợp đồng.`
                  : properties.length === 0
                    ? 'Nhà trọ chưa có cơ sở nào.'
                    : 'Chỉ phòng Trống mới lập được hợp đồng.'
              }
            >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {properties.length > 1 ? (
                <Field
                  id="lease-property"
                  label="Cơ sở"
                  required
                >
                  <SimpleSelect
                    id="lease-property"
                    value={propertyId || null}
                    onValueChange={(value) => void changeProperty(value)}
                    placeholder="Chọn cơ sở…"
                    options={properties.map((property) => ({
                      value: property.id,
                      label: property.name,
                    }))}
                  />
                </Field>
              ) : null}

              <Field
                id="lease-room"
                label="Phòng"
                required
                hint={
                  rooms.length > 0 && vacantRooms.length === 0
                    ? 'Cơ sở này không còn phòng Trống.'
                    : undefined
                }
                error={fieldError(fields, 'RoomId')}
                className={properties.length <= 1 ? 'lg:col-span-2' : undefined}
              >
                <SimpleSelect
                  id="lease-room"
                  value={roomId || null}
                  onValueChange={changeRoom}
                  placeholder="Chọn phòng trống…"
                  options={vacantRooms.map((room) => ({
                    value: room.id,
                    label: `${room.code} · ${formatMoney(room.rent)}`,
                  }))}
                  disabled={vacantRooms.length === 0}
                />
              </Field>

              <Field
                id="lease-template"
                label="Mẫu hợp đồng"
                required
                hint={
                  templates && templates.length === 0
                    ? 'Chưa có mẫu nào đang áp dụng. Tạo mẫu của nhà trọ hoặc nhờ admin áp dụng mẫu hệ thống.'
                    : 'Mẫu đang áp dụng được snapshot vào phiên bản hợp đồng.'
                }
                error={fieldError(fields, 'TemplateId')}
                className="lg:col-span-2"
              >
                <SimpleSelect
                  id="lease-template"
                  value={templateId || null}
                  onValueChange={setTemplateId}
                  placeholder="Chọn mẫu…"
                  options={(templates ?? []).map((template) => ({
                    value: template.id,
                    label: `${template.scope === 'System' ? 'Hệ thống' : 'Nhà trọ'} · ${template.name} (v${template.version})`,
                  }))}
                  disabled={!templates || templates.length === 0}
                />
              </Field>
            </div>
            </FormBlock>

            <FormBlock
              title="Người thuê"
              description="Hệ thống gửi link xác nhận tới email người thuê."
            >
              <RenterFields
                idPrefix="lease-renter"
                draft={renter}
                errors={fields}
                onChange={(patch) => setRenter({ ...renter, ...patch })}
              />
            </FormBlock>

            <FormBlock
              title="Thời hạn và thanh toán"
              description="Giá thuê và tiền cọc lấy từ phòng, có thể điều chỉnh theo thỏa thuận."
            >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field
                id="lease-start"
                label="Ngày bắt đầu"
                required
                error={fieldError(fields, 'StartDate')}
              >
                <DateInput
                  id="lease-start"
                  value={startDate}
                  max={endDate ? previousDayInput(endDate) : undefined}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </Field>

              <Field id="lease-end" label="Ngày kết thúc" required error={fieldError(fields, 'EndDate')}>
                <DateInput
                  id="lease-end"
                  value={endDate}
                  min={startDate ? nextDayInput(startDate) : undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </Field>

              <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
                <span className="text-ink-muted text-xs">Chọn nhanh thời hạn:</span>
                {[6, 12, 24].map((months) => (
                  <button
                    key={months}
                    type="button"
                    className="border-line bg-surface hover:border-brand hover:text-brand cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
                    onClick={() => applyDuration(months)}
                  >
                    {months} tháng
                  </button>
                ))}
                <span className="text-ink-muted text-xs">
                  {startDate && endDate
                    ? `${formatDateOnly(startDate)} → ${formatDateOnly(endDate)}`
                    : null}
                </span>
              </div>

              <Field id="lease-rent" label="Giá thuê (VND)" required error={fieldError(fields, 'Rent')}>
                <MoneyInput
                  id="lease-rent"
                  value={rent}
                  onChange={setRent}
                  placeholder="3.500.000"
                />
              </Field>

              <Field
                id="lease-deposit"
                label="Tiền cọc (VND)"
                required
                error={fieldError(fields, 'Deposit')}
              >
                <MoneyInput
                  id="lease-deposit"
                  value={deposit}
                  onChange={setDeposit}
                  placeholder="3.500.000"
                />
              </Field>

              <Field
                id="lease-cycle"
                label="Chu kỳ thanh toán"
                required
                error={fieldError(fields, 'BillingCycle')}
              >
                <SimpleSelect
                  id="lease-cycle"
                  value={billingCycle}
                  onValueChange={setBillingCycle}
                  options={BILLING_CYCLES.map((cycle) => ({ value: cycle, label: cycle }))}
                />
              </Field>

              <Field
                id="lease-due-day"
                label="Ngày đến hạn trong tháng"
                hint="Từ 1 đến 28."
                required
                error={fieldError(fields, 'PaymentDueDay')}
              >
                <Input
                  id="lease-due-day"
                  type="number"
                  min="1"
                  max="28"
                  value={paymentDueDay}
                  onChange={(event) => setPaymentDueDay(event.target.value)}
                  placeholder="VD: 10"
                />
              </Field>
            </div>
            </FormBlock>

            <div className="border-line bg-surface rounded-xl border px-4 py-3 text-[13px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink-muted">Thu kỳ đầu (giá thuê + cọc)</span>
                <strong className="tabular-nums">
                  {formatMoney((Number(rent) || 0) + (Number(deposit) || 0))}
                </strong>
              </div>
            </div>

            <FormError
              error={formError}
              labels={{
                RoomId: 'Phòng',
                TemplateId: 'Mẫu hợp đồng',
                StartDate: 'Ngày bắt đầu',
                EndDate: 'Ngày kết thúc',
                RenterFullName: 'Họ tên người thuê',
                RenterEmail: 'Email người thuê',
                RenterPhone: 'Số điện thoại',
                RenterAddress: 'Địa chỉ',
                RenterDob: 'Ngày sinh',
                Rent: 'Giá thuê',
                Deposit: 'Tiền cọc',
                PaymentDueDay: 'Ngày đến hạn',
              }}
            />

            <div className="flex flex-col items-start gap-2 pt-2 lg:flex-row lg:items-center lg:gap-4">
              <Button
                type="submit"
                loading={busy}
                disabled={!roomId || !templateId}
                icon={<PlusIcon />}
              >
                {busy ? 'Đang tạo…' : 'Tạo hợp đồng'}
              </Button>
              <p className="text-ink-muted text-xs">
                Hệ thống gửi link xác nhận tới email người thuê. Hợp đồng chỉ hiệu lực sau khi người thuê xác nhận.
              </p>
            </div>
          </form>
        </Section>
      ) : null}

      <Section
        title="Danh sách hợp đồng"
        description={leases ? `${leases.totalCount} hợp đồng.` : undefined}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Input
              className="w-full sm:w-60"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm người thuê, email, SĐT…"
              aria-label="Tìm hợp đồng"
            />
            <SimpleSelect
              className="w-full sm:w-56"
              value={status || 'all'}
              onValueChange={(value) => {
                setStatus(value === 'all' ? '' : value);
                setPage(1);
              }}
              placeholder="Trạng thái"
              ariaLabel="Lọc theo trạng thái hợp đồng"
              options={[
                { value: 'all', label: 'Trạng thái' },
                ...LEASE_STATUS_OPTIONS.map((option) => ({
                  ...option,
                  tone: LEASE_STATUS[option.value as keyof typeof LEASE_STATUS].tone,
                })),
              ]}
            />
          </div>
        }
      >
        {loading && !leases ? <Loading label="Đang tải hợp đồng…" /> : null}

        {leases && leases.items.length === 0 ? (
          <EmptyState
            title="Chưa có hợp đồng"
            body="Tạo hợp đồng từ một phòng Trống để bắt đầu."
          />
        ) : null}

        {leases && leases.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t min-[1120px]:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Phòng</TableHead>
                    <TableHead scope="col">Người thuê</TableHead>
                    <TableHead scope="col" className="hidden min-[1440px]:table-cell">Thời hạn</TableHead>
                    <TableHead scope="col">Giá thuê</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col" className="hidden min-[1440px]:table-cell">Ngày tạo</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Chi tiết
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leases.items.map((lease) => (
                    <TableRow key={lease.id}>
                      <TableCell className="font-semibold">
                        {roomLabel(lease)}
                        <span className="text-ink-muted block text-[11px] font-normal whitespace-nowrap tabular-nums min-[1440px]:hidden">
                          {formatDateOnly(lease.startDate)} → {formatDateOnly(lease.endDate)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="block">{lease.renterFullName}</span>
                        <span className="text-ink-muted block text-xs">{lease.renterEmail}</span>
                      </TableCell>
                      <TableCell className="text-ink-muted hidden text-[13px] whitespace-nowrap tabular-nums min-[1440px]:table-cell">
                        {formatDateOnly(lease.startDate)} → {formatDateOnly(lease.endDate)}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMoney(lease.rent)}</TableCell>
                      <TableCell>
                        <Badge tone={LEASE_STATUS[lease.status].tone}>
                          {LEASE_STATUS[lease.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-ink-muted hidden tabular-nums min-[1440px]:table-cell">
                        {formatDate(lease.createdAt)}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        <Link
                          title="Xem chi tiết hợp đồng"
                          aria-label={`Xem hợp đồng ${lease.roomCode ?? lease.renterFullName}`}
                          className="border-brand/15 bg-brand-soft text-brand hover:bg-brand/15 inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold no-underline"
                          href={`/owner/leases/${lease.id}`}
                        >
                          <EyeIcon className="size-3.5" />
                          Xem
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t min-[1120px]:hidden">
              {leases.items.map((lease) => (
                <li key={lease.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-semibold break-words">{roomLabel(lease)}</span>
                      <span className="text-ink-muted block text-xs break-all">
                        {lease.renterFullName} · {lease.renterEmail}
                      </span>
                    </div>
                    <Badge tone={LEASE_STATUS[lease.status].tone}>
                      {LEASE_STATUS[lease.status].label}
                    </Badge>
                  </div>
                  <p className="text-ink-muted mt-1 text-xs tabular-nums">
                    {formatDateOnly(lease.startDate)} → {formatDateOnly(lease.endDate)} ·{' '}
                    {formatMoney(lease.rent)}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-ink-muted text-xs tabular-nums">
                      Tạo {formatDate(lease.createdAt)}
                    </span>
                    <Link
                      className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                      href={`/owner/leases/${lease.id}`}
                    >
                      <EyeIcon className="size-3.5" />
                      Xem
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            <Pager
              page={leases.page}
              totalPages={leases.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>
    </>
  );
}
