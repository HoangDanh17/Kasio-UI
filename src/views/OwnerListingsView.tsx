'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { EyeIcon, PencilIcon, PlusIcon, RefreshCwIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { ApiError, api, assetUrl, fieldError, messageOf } from '@/api/client';
import type {
  CreateListingPayload,
  ListingResponse,
  ListingRevisionResponse,
  PagedResponse,
  PropertyResponse,
  RoomResponse,
  UpdateListingPayload,
} from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { FormError } from '@/components/FormError';
import { ImageLightbox } from '@/components/ImageLightbox';
import { ImageUploadField } from '@/components/ImageUploader';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  MoneyInput,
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
import { formatDate, formatMoney, formatNumber, joinList, splitList } from '@/lib/format';
import { LISTING_STATUS, LISTING_STATUS_OPTIONS } from '@/lib/status';
import { notify } from '@/lib/toast';

const PAGE_SIZE = 10;

type RoomOption = RoomResponse & { propertyName: string };

function revisionChanges(
  current: ListingRevisionResponse,
  pending: ListingRevisionResponse,
): string[] {
  const changes: string[] = [];

  if (current.title !== pending.title) changes.push('Tiêu đề');
  if (current.description !== pending.description) changes.push('Mô tả');
  if (current.rent !== pending.rent) {
    changes.push(`Giá thuê ${formatMoney(current.rent)} → ${formatMoney(pending.rent)}`);
  }
  if (current.deposit !== pending.deposit) {
    changes.push(`Tiền cọc ${formatMoney(current.deposit)} → ${formatMoney(pending.deposit)}`);
  }
  if (current.area !== pending.area) {
    changes.push(`Diện tích ${formatNumber(current.area)} m² → ${formatNumber(pending.area)} m²`);
  }
  if (current.addressHidden !== pending.addressHidden) {
    changes.push(`Ẩn địa chỉ: ${current.addressHidden ? 'Có' : 'Không'} → ${pending.addressHidden ? 'Có' : 'Không'}`);
  }
  if (joinList(current.amenities) !== joinList(pending.amenities)) changes.push('Tiện nghi');
  if (current.photos.length !== pending.photos.length) {
    changes.push(`Ảnh: ${current.photos.length} → ${pending.photos.length}`);
  }

  return changes;
}

export function OwnerListingsView() {
  const { has } = useAuth();
  const [listings, setListings] = useState<PagedResponse<ListingResponse> | null>(null);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [area, setArea] = useState('');
  const [addressHidden, setAddressHidden] = useState(false);
  const [amenities, setAmenities] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const savingRef = useRef(false);
  const [detail, setDetail] = useState<ListingResponse | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);

  const canWrite = has('listing.write');

  useEffect(() => {
    api<PropertyResponse[]>('/api/properties')
      .then(async (properties) => {
        const roomGroups = await Promise.all(
          properties.map(async (property) => {
            const pageResult = await api<PagedResponse<RoomResponse>>(
              `/api/properties/${property.id}/rooms?page=1&pageSize=100&status=Vacant`,
            );
            return pageResult.items.map((room) => ({
              ...room,
              propertyName: property.name,
            }));
          }),
        );
        setRooms(roomGroups.flat());
      })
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
      if (appliedSearch) query.set('search', appliedSearch);

      setListings(
        await api<PagedResponse<ListingResponse>>(`/api/listings?${query.toString()}`),
      );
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

  function resetForm() {
    setEditingId(null);
    setRoomId('');
    setTitle('');
    setDescription('');
    setRent('');
    setDeposit('');
    setArea('');
    setAddressHidden(false);
    setAmenities('');
    setPhotos([]);
    setFormError(null);
  }

  function openCreate() {
    resetForm();
    setShowForm(true);
  }

  function openEdit(listing: ListingResponse) {
    const content = listing.current ?? listing.pending;
    if (!content) return;

    setEditingId(listing.id);
    setRoomId(listing.roomId);
    setTitle(content.title);
    setDescription(content.description);
    setRent(String(content.rent));
    setDeposit(String(content.deposit));
    setArea(String(content.area));
    setAddressHidden(content.addressHidden);
    setAmenities(joinList(content.amenities));
    setPhotos(content.photos.map((photo) => photo.url));
    setFormError(null);
    setShowForm(true);
  }

  function chooseRoom(nextRoomId: string) {
    setRoomId(nextRoomId);
    const room = rooms.find((item) => item.id === nextRoomId);

    if (room) {
      setRent(String(room.rent));
      setDeposit(String(room.deposit));
      setArea(String(room.area));
      setAmenities(joinList(room.amenities.map((amenity) => amenity.name)));
      setPhotos(room.images);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current) return;
    setFormError(null);

    if (!roomId) return;

    const base = {
      title: title.trim(),
      description: description.trim(),
      rent: Number(rent) || 0,
      deposit: Number(deposit) || 0,
      area: Number(area) || 0,
      addressHidden,
      amenities: splitList(amenities),
      photos: photos.map((url, index) => ({ url, isCover: index === 0 })),
    };

    const wasEditing = Boolean(editingId);
    setBusy(true);
    savingRef.current = true;

    try {
      let saved: ListingResponse;

      if (editingId) {
        saved = await api<ListingResponse>(`/api/listings/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(base satisfies UpdateListingPayload),
        });
      } else {
        saved = await api<ListingResponse>('/api/listings', {
          method: 'POST',
          body: JSON.stringify({ ...base, roomId } satisfies CreateListingPayload),
        });
      }

      const revisionNo = saved.pending?.revisionNo ?? saved.current?.revisionNo;
      const message = wasEditing
        ? saved.pending
          ? `Đã gửi bản cập nhật #${revisionNo} để duyệt`
          : 'Đã cập nhật tin đăng'
        : saved.pending
          ? `Đã tạo tin và gửi duyệt bản #${revisionNo}`
          : 'Đã tạo tin và hiển thị trên marketplace';

      if (wasEditing) {
        notify.updated(message, {
          description: saved.pending
            ? 'Bản công khai vẫn giữ nguyên cho tới khi được duyệt.'
            : undefined,
        });
      } else {
        notify.created(message);
      }

      setShowForm(false);
      resetForm();
      await load();
      setDetail(saved);
    } catch (submitError) {
      setFormError(submitError);
    } finally {
      savingRef.current = false;
      setBusy(false);
    }
  }

  async function closeListing(listing: ListingResponse) {
    setBusy(true);
    setActionError(null);

    try {
      await api<ListingResponse>(`/api/listings/${listing.id}/close`, { method: 'POST' });
      notify.deleted('Đã gỡ tin đăng', { description: listing.current?.title });
      await load();
    } catch (closeError) {
      setActionError(closeError);
      notify.error(messageOf(closeError));
    } finally {
      setBusy(false);
    }
  }

  async function reopenListing(listing: ListingResponse) {
    setBusy(true);
    setActionError(null);

    try {
      await api<ListingResponse>(`/api/listings/${listing.id}/reopen`, { method: 'POST' });
      notify.updated('Đã đăng lại tin', { description: listing.current?.title });
      await load();
    } catch (reopenError) {
      setActionError(reopenError);
      notify.error(messageOf(reopenError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Tin đăng"
        description="Đăng tin cho phòng trống, gửi duyệt và theo dõi trạng thái hiển thị."
        actions={
          canWrite ? (
            <Button
              variant={showForm ? 'ghost' : 'primary'}
              icon={showForm ? <XIcon /> : <PlusIcon />}
              onClick={() => (showForm ? (setShowForm(false), resetForm()) : openCreate())}
            >
              {showForm ? 'Đóng form' : 'Tạo tin đăng'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      {showForm ? (
        <Section
          title={editingId ? 'Sửa tin đăng' : 'Tin đăng mới'}
          description="Tin mới vào hàng chờ duyệt; tenant bật tự duyệt thì hiển thị ngay. Sửa tin đã publish sẽ tạo bản chờ duyệt, bản cũ vẫn hiển thị."
        >
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <fieldset disabled={busy} className="contents">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Field id="listing-room" label="Phòng" required className="xl:col-span-2">
                <SimpleSelect
                  id="listing-room"
                  className="w-full"
                  value={roomId || null}
                  onValueChange={chooseRoom}
                  placeholder="Chọn phòng đang trống…"
                  disabled={Boolean(editingId) || rooms.length === 0}
                  options={rooms.map((room) => ({
                    value: room.id,
                    label: `${room.propertyName} · ${room.code}`,
                    description: `${formatNumber(room.area)} m² · ${formatMoney(room.rent)}/tháng`,
                  }))}
                />
              </Field>

              <Field id="listing-title" label="Tiêu đề" required error={fieldError(fields, 'Title')}>
                <Input
                  id="listing-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="VD: Phòng trọ sạch gần trung tâm"
                />
              </Field>

              <Field id="listing-area" label="Diện tích (m²)" required>
                <Input
                  id="listing-area"
                  type="number"
                  min="0"
                  step="0.1"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  placeholder="VD: 25"
                />
              </Field>

              <Field id="listing-rent" label="Giá thuê (VND)" required>
                <MoneyInput
                  id="listing-rent"
                  value={rent}
                  onChange={setRent}
                  placeholder="VD: 6.500.000"
                />
              </Field>

              <Field id="listing-deposit" label="Tiền cọc (VND)" required>
                <MoneyInput
                  id="listing-deposit"
                  value={deposit}
                  onChange={setDeposit}
                  placeholder="VD: 6.500.000"
                />
              </Field>

              <Field
                id="listing-description"
                label="Mô tả"
                hint="Không bắt buộc, nhập bao nhiêu cũng được (tối đa 4000 ký tự)."
                error={fieldError(fields, 'Description')}
                className="xl:col-span-2"
              >
                <Textarea
                  id="listing-description"
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Mô tả phòng, tiện nghi, nội quy, vị trí…"
                />
              </Field>

              <Field
                id="listing-amenities"
                label="Tiện nghi"
                hint="Cách nhau bằng dấu phẩy."
                className="xl:col-span-2"
              >
                <Input
                  id="listing-amenities"
                  value={amenities}
                  onChange={(event) => setAmenities(event.target.value)}
                  placeholder="Wifi, Máy lạnh, Chỗ để xe"
                />
              </Field>

              <Field
                id="listing-photos"
                label="Ảnh tin đăng"
                hint="Không bắt buộc. Ảnh đầu tiên là ảnh bìa. Tối đa 20 ảnh."
                className="xl:col-span-2"
              >
                <ImageUploadField value={photos} onChange={setPhotos} max={20} />
              </Field>

              <label className="flex items-center gap-2 text-[13px] xl:col-span-2">
                <input
                  type="checkbox"
                  checked={addressHidden}
                  onChange={(event) => setAddressHidden(event.target.checked)}
                />
                Ẩn số nhà/địa chỉ chính xác trên marketplace
              </label>
            </div>

            <FormError
              error={formError}
              labels={{
                Title: 'Tiêu đề',
                Description: 'Mô tả',
                Rent: 'Giá thuê',
                Deposit: 'Tiền cọc',
                Area: 'Diện tích',
                Photos: 'Ảnh tin đăng',
                Amenities: 'Tiện nghi',
                RoomId: 'Phòng',
              }}
            />

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" loading={busy} disabled={!roomId}>
                {editingId ? 'Lưu thay đổi' : 'Gửi tin đăng'}
              </Button>
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                disabled={busy}
              >
                Hủy
              </Button>
            </div>
            </fieldset>
          </form>
        </Section>
      ) : null}

      <Section
        title="Danh sách tin đăng"
        description={listings ? `${listings.totalCount} tin phù hợp.` : undefined}
        actions={
          <div className="flex flex-wrap gap-2">
            <SimpleSelect
              className="w-44"
              value={status || null}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              placeholder="Trạng thái"
              options={LISTING_STATUS_OPTIONS}
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm tiêu đề…"
              className="w-44"
            />
            <Button
              variant="ghost"
              icon={<RotateCcwIcon className="size-3.5" />}
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setStatus('');
                setPage(1);
              }}
              disabled={!search.trim() && !appliedSearch && !status}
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
        {loading && !listings ? (
          <Loading />
        ) : !listings || listings.items.length === 0 ? (
          <EmptyState
            title="Chưa có tin đăng"
            body="Chọn một phòng đang trống để tạo tin đăng đầu tiên."
          />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:hidden">
              {listings.items.map((listing) => {
                const content = listing.current ?? listing.pending;
                const meta = LISTING_STATUS[listing.status];

                return (
                  <article
                    key={listing.id}
                    className="border-line bg-surface min-w-0 overflow-hidden rounded-xl border p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {content?.title ?? 'Chưa có nội dung'}
                        </p>
                        <p className="text-ink-muted mt-0.5 text-xs">
                          {content ? `${formatNumber(content.area)} m²` : ''}
                          {listing.pending && listing.current ? ' · có bản chờ duyệt' : ''}
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-semibold tabular-nums">
                        {formatMoney(content?.rent ?? 0)}/tháng
                      </span>
                      <span className="text-ink-muted">
                        Cọc {formatMoney(content?.deposit ?? 0)}
                      </span>
                    </div>

                    {listing.pending?.rejectReason ? (
                      <p className="text-danger mt-2 text-xs">
                        {listing.pending.rejectReason}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        className="h-8 flex-1 px-2 text-xs"
                        icon={<EyeIcon className="size-3.5" />}
                        onClick={() => setDetail(listing)}
                      >
                        Xem tin
                      </Button>
                      {canWrite && listing.status === 'Closed' ? (
                        <Button
                          variant="edit"
                          className="h-8 flex-1 px-2 text-xs"
                          disabled={busy}
                          onClick={() => void reopenListing(listing)}
                        >
                          Đăng lại
                        </Button>
                      ) : canWrite ? (
                        <>
                          <Button
                            variant="edit"
                            className="h-8 flex-1 px-2 text-xs"
                            icon={<PencilIcon className="size-3.5" />}
                            disabled={Boolean(listing.pending && listing.current)}
                            onClick={() => openEdit(listing)}
                          >
                            Sửa
                          </Button>
                          <Button
                            variant="danger"
                            className="h-8 flex-1 px-2 text-xs"
                            disabled={busy}
                            onClick={() => void closeListing(listing)}
                          >
                            Gỡ tin
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>

          <div
            aria-busy={loading}
            className={`border-line hidden overflow-x-auto rounded-xl border transition-opacity xl:block ${loading ? 'pointer-events-none opacity-60' : ''}`}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tin đăng</TableHead>
                  <TableHead>Giá thuê</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Chi tiết</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {listings.items.map((listing) => {
                  const content = listing.current ?? listing.pending;
                  const meta = LISTING_STATUS[listing.status];
                  return (
                    <TableRow key={listing.id}>
                      <TableCell>
                        <span className="block max-w-[320px] truncate font-semibold" title={content?.title ?? 'Chưa có nội dung'}>
                          {content?.title ?? 'Chưa có nội dung'}
                        </span>
                        <span className="text-ink-muted block text-xs">
                          {content ? `${formatNumber(content.area)} m²` : ''}
                          {listing.pending && listing.current ? ' · có bản chờ duyệt' : ''}
                        </span>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatMoney(content?.rent ?? 0)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {listing.pending?.rejectReason ? (
                          <span className="text-danger mt-1 block text-[10.5px]">
                            {listing.pending.rejectReason}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => setDetail(listing)}
                          className="text-brand inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold"
                        >
                          <EyeIcon className="size-3.5" /> Xem tin
                        </button>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {canWrite && listing.status === 'Closed' ? (
                            <Button
                              variant="edit"
                              className="h-7 px-2 text-xs"
                              disabled={busy}
                              onClick={() => void reopenListing(listing)}
                            >
                              Đăng lại
                            </Button>
                          ) : canWrite ? (
                            <>
                              <Button
                                variant="edit"
                                className="h-7 px-2 text-xs"
                                icon={<PencilIcon className="size-3.5" />}
                                disabled={Boolean(listing.pending && listing.current)}
                                title={
                                  listing.pending && listing.current
                                    ? 'Đang có bản chờ duyệt. Chờ admin duyệt hoặc từ chối rồi mới sửa tiếp.'
                                    : undefined
                                }
                                onClick={() => openEdit(listing)}
                              >
                                {listing.pending && listing.current ? 'Chờ duyệt' : 'Sửa'}
                              </Button>
                              <Button
                                variant="danger"
                                className="h-7 px-2 text-xs"
                                disabled={busy}
                                onClick={() => void closeListing(listing)}
                              >
                                Gỡ tin
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </>
        )}

        {listings ? (
          <Pager page={page} totalPages={listings.totalPages} onChange={setPage} disabled={loading} />
        ) : null}
      </Section>

      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          {detail && (detail.pending ?? detail.current) ? (
            (() => {
              const content = (detail.pending ?? detail.current)!;
              const photos = content.photos.map((photo) => photo.url);
              const meta = LISTING_STATUS[detail.status];
              const changes =
                detail.current && detail.pending
                  ? revisionChanges(detail.current, detail.pending)
                  : [];

              return (
                <>
                  <DialogHeader>
                    <DialogTitle>{content.title}</DialogTitle>
                    <DialogDescription>
                      {detail.pending && detail.current
                        ? 'Bản cập nhật đang chờ duyệt; bản công khai vẫn hiển thị trên marketplace.'
                        : 'Thông tin tin đăng và trạng thái hiển thị.'}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {detail.current ? <Badge>Bản công khai #{detail.current.revisionNo}</Badge> : null}
                    {detail.pending ? <Badge tone="warn">Bản chờ duyệt #{detail.pending.revisionNo}</Badge> : null}
                  </div>

                  {detail.current && detail.pending ? (
                    <div className="border-warn/30 bg-warn-soft/40 rounded-xl border px-3.5 py-3">
                      <p className="text-warn text-[11px] font-semibold tracking-[0.06em] uppercase">
                        Thay đổi so với bản đang công khai
                      </p>
                      {changes.length > 0 ? (
                        <ul className="text-ink-soft mt-1.5 mb-0 list-disc space-y-1 pl-4 text-[12.5px]">
                          {changes.map((change) => (
                            <li key={change}>{change}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-ink-muted mt-1 text-[12.5px]">
                          Nội dung không đổi so với bản đang công khai.
                        </p>
                      )}
                    </div>
                  ) : null}

                  {photos.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((photo, index) => (
                        <button
                          key={photo}
                          type="button"
                          onClick={() => setPhotoIndex(index)}
                          aria-label={`Xem ảnh ${index + 1} của tin đăng`}
                          className="border-line aspect-[4/3] cursor-zoom-in overflow-hidden rounded-lg border"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={assetUrl(photo)} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <dl className="grid gap-2.5 text-[13px] sm:grid-cols-2">
                    {[
                      { label: 'Giá thuê', value: `${formatMoney(content.rent)} / tháng` },
                      { label: 'Tiền cọc', value: formatMoney(content.deposit) },
                      { label: 'Diện tích', value: `${formatNumber(content.area)} m²` },
                      { label: 'Ẩn địa chỉ', value: content.addressHidden ? 'Có' : 'Không' },
                      { label: 'Tạo lúc', value: formatDate(detail.createdAt) },
                      { label: 'Cập nhật', value: formatDate(detail.updatedAt) },
                    ].map((row) => (
                      <div key={row.label} className="border-line rounded-lg border px-3 py-2">
                        <dt className="text-ink-muted text-[10.5px] font-semibold uppercase tracking-[0.07em]">
                          {row.label}
                        </dt>
                        <dd className="mt-0.5 font-medium">{row.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div>
                    <p className="text-ink-soft mb-1 text-[12px] font-semibold">Mô tả</p>
                    <p className="text-ink-muted text-[13px] whitespace-pre-line">{content.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {content.amenities.map((amenity) => (
                      <span key={amenity} className="bg-surface-alt text-ink-muted rounded-full px-2 py-0.5 text-[11px]">
                        {amenity}
                      </span>
                    ))}
                  </div>

                  {detail.pending?.rejectReason ? (
                    <p className="border-danger/30 bg-danger-soft text-danger rounded-lg border px-3 py-2 text-[12.5px]">
                      Lý do từ chối trước đó: {detail.pending.rejectReason}
                    </p>
                  ) : null}

                  <div className="border-line flex flex-wrap justify-end gap-2 border-t pt-3">
                    {canWrite && detail.status === 'Closed' ? (
                      <Button
                        variant="edit"
                        loading={busy}
                        onClick={() => void reopenListing(detail)}
                      >
                        Đăng lại tin
                      </Button>
                    ) : canWrite ? (
                      <>
                        <Button
                          variant="edit"
                          icon={<PencilIcon className="size-4" />}
                          disabled={Boolean(detail.pending && detail.current)}
                          title={
                            detail.pending && detail.current
                              ? 'Đang có bản chờ duyệt. Chờ admin duyệt hoặc từ chối rồi mới sửa tiếp.'
                              : undefined
                          }
                          onClick={() => {
                            openEdit(detail);
                            setDetail(null);
                          }}
                        >
                          {detail.pending && detail.current ? 'Chờ duyệt' : 'Sửa tin'}
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => void closeListing(detail)}
                        >
                          Gỡ tin
                        </Button>
                      </>
                    ) : null}
                  </div>
                </>
              );
            })()
          ) : null}
        </DialogContent>
      </Dialog>

      <ImageLightbox
        images={(detail?.pending ?? detail?.current)?.photos.map((photo) => photo.url) ?? []}
        open={photoIndex !== null}
        index={photoIndex ?? 0}
        title={(detail?.pending ?? detail?.current)?.title}
        onOpenChange={(open) => {
          if (!open) setPhotoIndex(null);
        }}
      />
    </>
  );
}
