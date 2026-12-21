'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CopyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  SearchIcon,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ApiError, api, assetUrl, fieldError, messageOf } from '@/api/client';
import type {
  PagedResponse,
  PropertyResponse,
  RoomResponse,
  RoomStatus,
  UpdateRoomPayload,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import {
  Badge,
  Button,
  CloseIcon,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatArea, formatMoney, formatWardProvince } from '@/lib/format';
import { AmenityEditor, type AmenityDraft } from '@/components/AmenityEditor';
import { FormError } from '@/components/FormError';
import { ImageUploadField } from '@/components/ImageUploader';
import { ROOM_STATUS, roomStatusOptions } from '@/lib/status';
import { notify } from '@/lib/toast';

type RoomDraft = {
  code: string;
  area: string;
  rent: string;
  deposit: string;
  amenities: AmenityDraft[];
  images: string[];
  status: RoomStatus;
};

const EMPTY_DRAFT: RoomDraft = {
  code: '',
  area: '',
  rent: '',
  deposit: '',
  amenities: [],
  images: [],
  status: 'Vacant',
};

function draftFromRoom(room: RoomResponse): RoomDraft {
  return {
    code: room.code,
    area: String(room.area),
    rent: String(room.rent),
    deposit: String(room.deposit),
    amenities: room.amenities.map((amenity) => ({
      name: amenity.name,
      quantity: String(amenity.quantity),
    })),
    images: room.images ?? [],
    status: room.status,
  };
}

function RoomActions({
  room,
  onEdit,
}: {
  room: RoomResponse;
  onEdit: (room: RoomResponse) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Hành động phòng ${room.code}`}
        className={buttonVariants({
          variant: 'secondary',
          size: 'icon-sm',
          className: 'hover:bg-surface-alt hover:text-ink aria-expanded:bg-surface-alt',
        })}
      >
        <MoreHorizontalIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={() => onEdit(room)}>
          <PencilIcon />
          Sửa phòng
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            void navigator.clipboard.writeText(room.code).catch(() => undefined);
          }}
        >
          <CopyIcon />
          Sao chép mã phòng
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function OwnerPropertyRoomsView({ propertyId }: { propertyId: string }) {
  const { has } = useAuth();
  const [property, setProperty] = useState<PropertyResponse | null>(null);
  const [rooms, setRooms] = useState<PagedResponse<RoomResponse> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RoomResponse | null>(null);
  const [draft, setDraft] = useState<RoomDraft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const canWrite = has('room.write');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadProperty = useCallback(async () => {
    const properties = await api<PropertyResponse[]>('/api/properties');
    return properties.find((item) => item.id === propertyId) ?? null;
  }, [propertyId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: '20',
      });

      if (appliedSearch) query.set('search', appliedSearch);
      if (statusFilter) query.set('status', statusFilter);

      const [currentProperty, roomPage] = await Promise.all([
        loadProperty(),
        api<PagedResponse<RoomResponse>>(
          `/api/properties/${propertyId}/rooms?${query.toString()}`,
        ),
      ]);

      setProperty(currentProperty);
      setRooms(roomPage);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, loadProperty, page, propertyId, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const fields = formError instanceof ApiError ? formError.fields : undefined;
  const lockedByLease =
    Boolean(editing) && (editing?.status === 'Occupied' || editing?.status === 'Ending');
  const statusOptions = useMemo(
    () => (editing ? roomStatusOptions(editing.status) : []),
    [editing],
  );
  const filterCount = [appliedSearch, statusFilter].filter(Boolean).length;

  function openCreate() {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(room: RoomResponse) {
    setEditing(room);
    setDraft(draftFromRoom(room));
    setFormError(null);
    setDialogOpen(true);
  }

  function closeForm() {
    setDialogOpen(false);
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);

    const payload = {
      code: draft.code.trim(),
      area: Number(draft.area),
      rent: Number(draft.rent),
      deposit: Number(draft.deposit),
      amenities: draft.amenities
        .filter((amenity) => amenity.name.trim())
        .map((amenity) => ({
          name: amenity.name.trim(),
          quantity: Math.max(1, Number(amenity.quantity) || 1),
        })),
      images: draft.images,
    };

    try {
       if (editing) {
         await api<RoomResponse>(`/api/rooms/${editing.id}`, {
           method: 'PUT',
           body: JSON.stringify({ ...payload, status: draft.status } satisfies UpdateRoomPayload),
         });
         notify.updated('Đã cập nhật phòng', { description: payload.code });
       } else {
         await api<RoomResponse>(`/api/properties/${propertyId}/rooms`, {
           method: 'POST',
           body: JSON.stringify(payload),
         });
         notify.created('Đã tạo phòng', { description: payload.code });
       }

      closeForm();
      await load();
     } catch (submitError) {
       setFormError(submitError);
       notify.error(messageOf(submitError));
     } finally {
      setBusy(false);
    }
  }

  if (loading && !rooms) {
    return <Loading label="Đang tải phòng…" />;
  }

  return (
    <>
      <PageHeader
        title={property ? property.name : 'Cơ sở'}
        description={
          property
            ? [property.address, formatWardProvince(property.ward, property.province)]
                .filter((part) => part !== '—')
                .join(', ')
            : 'Không tìm thấy cơ sở trong danh sách của bạn.'
        }
        actions={
          canWrite && property ? (
            <Button icon={<PlusIcon />} onClick={openCreate}>
              Thêm phòng
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {!property && !error ? (
        <EmptyState
          title="Không tìm thấy cơ sở"
          body="Cơ sở này không thuộc nhà trọ của bạn hoặc đã bị lưu trữ."
        />
      ) : null}

      <Section
        title="Danh sách phòng"
        description={rooms ? `${rooms.totalCount} phòng trong cơ sở.` : undefined}
      >
        <div className="border-line bg-surface-alt/60 mb-4 rounded-xl border p-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative block w-full sm:w-[320px]">
              <span className="sr-only">Tìm phòng</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm theo mã phòng…"
                aria-label="Tìm phòng"
              />
            </label>

            <div className="w-[calc(50%-5px)] sm:w-[190px]">
            <SimpleSelect
              value={statusFilter || 'all'}
              onValueChange={(value) => {
                setStatusFilter(value === 'all' ? '' : value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Trạng thái' },
                ...(Object.keys(ROOM_STATUS) as RoomStatus[]).map((value) => ({
                  value,
                  label: ROOM_STATUS[value].label,
                  tone: ROOM_STATUS[value].tone,
                })),
              ]}
              ariaLabel="Lọc theo trạng thái phòng"
            />
            </div>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setStatusFilter('');
                setPage(1);
              }}
              disabled={filterCount === 0}
              className="text-ink-muted hover:text-ink inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcwIcon className="size-3.5" />
              Xóa lọc
            </button>
          </div>
          <p className="text-ink-muted mt-2 text-xs">
            {filterCount > 0
              ? `${filterCount} bộ lọc đang bật${loading ? ' · đang tải…' : ''}`
              : 'Lọc theo mã phòng và trạng thái, áp dụng ngay.'}
          </p>
        </div>

        {rooms && rooms.items.length === 0 ? (
          <EmptyState
            title={filterCount > 0 ? 'Không có phòng phù hợp' : 'Chưa có phòng'}
            body={
              filterCount > 0
                ? 'Thử từ khóa khác hoặc chọn trạng thái khác.'
                : 'Tạo phòng đầu tiên để có thể lập hợp đồng thuê.'
            }
          />
        ) : null}

        {rooms && rooms.items.length > 0 ? (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Mã phòng</TableHead>
                    <TableHead scope="col">Diện tích</TableHead>
                    <TableHead scope="col">Giá thuê</TableHead>
                    <TableHead scope="col">Tiền cọc</TableHead>
                    <TableHead scope="col">Tiện nghi</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Hành động
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rooms.items.map((room) => (
                    <TableRow key={room.id}>
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          {room.images?.length ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={assetUrl(room.images[0])}
                              alt={`Hiện trạng ${room.code}`}
                              className="border-line size-9 rounded-lg border object-cover"
                            />
                          ) : (
                            <span className="border-line text-ink-muted grid size-9 place-items-center rounded-lg border text-[10px]">
                              Ảnh
                            </span>
                          )}
                          <span className="font-semibold">{room.code}</span>
                        </span>
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatArea(room.area)}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMoney(room.rent)}</TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatMoney(room.deposit)}
                      </TableCell>
                      <TableCell className="text-ink-muted max-w-[220px] text-[13px]">
                        {room.amenities.length > 0 ? (
                          <span
                            className="block truncate"
                            title={room.amenities
                              .map((amenity) => `${amenity.name} ×${amenity.quantity}`)
                              .join(', ')}
                          >
                            {room.amenities
                              .map((amenity) => `${amenity.name} ×${amenity.quantity}`)
                              .join(', ')}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge tone={ROOM_STATUS[room.status].tone}>
                          {ROOM_STATUS[room.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        {canWrite ? (
                          <RoomActions room={room} onEdit={openEdit} />
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="divide-line border-line divide-y border-t xl:hidden">
              {rooms.items.map((room) => (
                <li key={room.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="flex items-center gap-2 font-semibold">
                        {room.images?.length ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={assetUrl(room.images[0])}
                            alt={`Hiện trạng ${room.code}`}
                            className="border-line size-9 rounded-lg border object-cover"
                          />
                        ) : null}
                        {room.code}
                      </span>
                      <span className="text-ink-muted block text-xs tabular-nums">
                        {formatArea(room.area)} · {formatMoney(room.rent)}
                        {room.images?.length ? ` · ${room.images.length} ảnh` : ''}
                      </span>
                    </div>
                    <Badge tone={ROOM_STATUS[room.status].tone}>
                      {ROOM_STATUS[room.status].label}
                    </Badge>
                  </div>
                  {room.amenities.length > 0 ? (
                    <span className="text-ink-muted mt-1 block text-xs break-words">
                      {room.amenities
                        .map((amenity) => `${amenity.name} ×${amenity.quantity}`)
                        .join(', ')}
                    </span>
                  ) : null}
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-ink-muted text-xs tabular-nums">
                      Cọc {formatMoney(room.deposit)}
                    </span>
                    {canWrite ? (
                      <RoomActions room={room} onEdit={openEdit} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>

            <Pager
              page={rooms.page}
              totalPages={rooms.totalPages}
              onChange={setPage}
              disabled={loading}
            />
          </>
        ) : null}
      </Section>

      <Dialog open={dialogOpen} onOpenChange={(open) => (open ? setDialogOpen(true) : closeForm())}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Sửa phòng ${editing.code}` : 'Thêm phòng mới'}</DialogTitle>
            <DialogDescription>
              {editing
                ? lockedByLease
                  ? 'Phòng đang có người thuê: chỉ được cập nhật ảnh hiện trạng và vật dụng. Giá thuê, tiền cọc, diện tích, mã phòng và trạng thái đang bị khóa để không ảnh hưởng hợp đồng.'
                  : 'Chỉ hiển thị các trạng thái mà phòng có thể chuyển tới từ trạng thái hiện tại.'
                : 'Phòng mới bắt đầu ở trạng thái Trống. Có thể khai báo vật dụng ngay bây giờ.'}
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            {lockedByLease ? (
              <div className="border-warn/30 bg-warn-soft/40 text-ink-soft mb-2 rounded-xl border px-3.5 py-3 text-[13px]">
                Phòng <strong>{editing?.code}</strong> đang có hợp đồng hiệu lực. Giá thuê, tiền
                cọc, diện tích, mã phòng và trạng thái không thể sửa; chỉ ảnh hiện trạng và vật
                dụng được cập nhật.
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="room-code" label="Mã phòng" required error={fieldError(fields, 'Code')}>
                <Input
                  id="room-code"
                  value={draft.code}
                  onChange={(event) => setDraft({ ...draft, code: event.target.value })}
                  placeholder="A101"
                  disabled={lockedByLease}
                />
              </Field>

              <Field
                id="room-area"
                label="Diện tích (m²)"
                required
                error={fieldError(fields, 'Area')}
              >
                <Input
                  id="room-area"
                  type="number"
                  min="0"
                  step="0.1"
                  value={draft.area}
                  onChange={(event) => setDraft({ ...draft, area: event.target.value })}
                  placeholder="25"
                  disabled={lockedByLease}
                />
              </Field>

              <Field id="room-rent" label="Giá thuê (VND)" required error={fieldError(fields, 'Rent')}>
                <MoneyInput
                  id="room-rent"
                  value={draft.rent}
                  onChange={(rent) => setDraft({ ...draft, rent })}
                  placeholder="3.500.000"
                  disabled={lockedByLease}
                />
              </Field>

              <Field
                id="room-deposit"
                label="Tiền cọc (VND)"
                required
                error={fieldError(fields, 'Deposit')}
              >
                <MoneyInput
                  id="room-deposit"
                  value={draft.deposit}
                  onChange={(deposit) => setDraft({ ...draft, deposit })}
                  placeholder="3.500.000"
                  disabled={lockedByLease}
                />
              </Field>

              <Field
                id="room-images"
                label="Ảnh hiện trạng phòng & vật dụng"
                hint="Tối đa 8 ảnh. Dùng để đối chiếu tình trạng khi nhận/trả phòng."
                className="sm:col-span-2"
              >
                <ImageUploadField
                  value={draft.images}
                  onChange={(images) => setDraft({ ...draft, images })}
                />
              </Field>

              <Field
                id="room-amenities"
                label="Vật dụng trong phòng"
                hint="Khai báo từng món kèm số lượng, ví dụ máy giặt ×1, máy lạnh ×2."
                error={fieldError(fields, 'Amenities')}
                className="sm:col-span-2"
              >
                <AmenityEditor
                  value={draft.amenities}
                  onChange={(amenities) => setDraft({ ...draft, amenities })}
                />
              </Field>

              {editing ? (
                <Field
                  id="room-status"
                  label="Trạng thái"
                  required
                  error={fieldError(fields, 'Status')}
                  className="sm:col-span-2"
                >
                  <SimpleSelect
                    id="room-status"
                    value={draft.status}
                    onValueChange={(status) =>
                      setDraft({ ...draft, status: status as RoomStatus })
                    }
                    options={statusOptions}
                    disabled={lockedByLease}
                  />
                </Field>
              ) : null}
            </div>

            <FormError
              error={formError}
              labels={{
                Code: 'Mã phòng',
                Area: 'Diện tích',
                Rent: 'Giá thuê',
                Deposit: 'Tiền cọc',
                Status: 'Trạng thái',
                Amenities: 'Vật dụng',
              }}
            />

            <div className="border-line mt-2 flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" type="button" onClick={closeForm} disabled={busy}>
                Hủy
              </Button>
              <Button type="submit" loading={busy}>
                {editing ? 'Lưu thay đổi' : 'Tạo phòng'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
