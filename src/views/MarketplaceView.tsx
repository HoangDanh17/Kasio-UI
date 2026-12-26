'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { RefreshCwIcon, RotateCcwIcon } from 'lucide-react';
import { ApiError, api, assetUrl, fieldError, messageOf } from '@/api/client';
import type {
  CreateViewingRequestPayload,
  MarketplaceListingDetail,
  MarketplaceListingSummary,
  PagedResponse,
} from '@/api/types';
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
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { notify } from '@/lib/toast';
import { FormError } from '@/components/FormError';
import { ImageLightbox } from '@/components/ImageLightbox';
import { VietnamAddressFields } from '@/components/VietnamAddressFields';

const PAGE_SIZE = 9;
const MIN_LEAD_TIME_MS = 60_000;
const SORTS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá thấp → cao' },
  { value: 'price_desc', label: 'Giá cao → thấp' },
  { value: 'area_desc', label: 'Diện tích lớn' },
];

export function MarketplaceView() {
  const [listings, setListings] = useState<PagedResponse<MarketplaceListingSummary> | null>(null);
  const [province, setProvince] = useState('');
  const [ward, setWard] = useState('');
  const [minRent, setMinRent] = useState('');
  const [minArea, setMinArea] = useState('');
  const [maxArea, setMaxArea] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MarketplaceListingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<unknown>(null);

  const [seekerName, setSeekerName] = useState('');
  const [seekerPhone, setSeekerPhone] = useState('');
  const [message, setMessage] = useState('');
  const [desiredAt, setDesiredAt] = useState('');
  const [desiredAtError, setDesiredAtError] = useState<string | null>(null);
  const [minDesiredAt, setMinDesiredAt] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestError, setRequestError] = useState<unknown>(null);
  const requestFields = requestError instanceof ApiError ? requestError.fields : undefined;
  const [requestSent, setRequestSent] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        sort,
      });

      if (province.trim()) query.set('province', province.trim());
      if (ward.trim()) query.set('ward', ward.trim());
      if (minRent) query.set('minRent', minRent);
      if (minArea) query.set('minArea', minArea);
      if (maxArea) query.set('maxArea', maxArea);

      setListings(
        await api<PagedResponse<MarketplaceListingSummary>>(
          `/api/marketplace/listings?${query.toString()}`,
          {},
          { auth: false },
        ),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [maxArea, minArea, minRent, page, province, sort, ward]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setMinDesiredAt('');
      setDesiredAtError(null);
      return;
    }

    setDetailLoading(true);
    setDetailError(null);
    setRequestSent(false);
    setRequestError(null);
    setDesiredAtError(null);
    setMinDesiredAt(toDateTimeLocalValue(new Date(Date.now() + MIN_LEAD_TIME_MS)));

    api<MarketplaceListingDetail>(
      `/api/marketplace/listings/${selectedId}`,
      {},
      { auth: false },
    )
      .then(setDetail)
      .catch(setDetailError)
      .finally(() => setDetailLoading(false));
  }, [selectedId]);

  async function submitViewingRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;

    const desiredAtDate = desiredAt ? new Date(desiredAt) : null;

    if (
      desiredAtDate &&
      (!Number.isFinite(desiredAtDate.getTime()) || desiredAtDate.getTime() <= Date.now())
    ) {
      setDesiredAtError('Thời gian mong muốn phải ở tương lai.');
      setRequestError(null);
      return;
    }

    setDesiredAtError(null);
    setRequestBusy(true);
    setRequestError(null);

    const payload: CreateViewingRequestPayload = {
      name: seekerName.trim(),
      phone: seekerPhone.trim(),
      message: message.trim() || null,
      desiredAt: desiredAtDate ? desiredAtDate.toISOString() : null,
    };

    try {
      await api(
        `/api/marketplace/listings/${selectedId}/viewing-requests`,
        { method: 'POST', body: JSON.stringify(payload) },
        { auth: false },
      );
      setRequestSent(true);
      setSeekerName('');
      setSeekerPhone('');
      setMessage('');
      setDesiredAt('');
      setDesiredAtError(null);
      setMinDesiredAt(toDateTimeLocalValue(new Date(Date.now() + MIN_LEAD_TIME_MS)));
      notify.created('Đã gửi yêu cầu xem phòng');
    } catch (submitError) {
      setRequestError(submitError);
      notify.error(messageOf(submitError));
    } finally {
      setRequestBusy(false);
    }
  }

  const filterCount = [province, ward, minRent, minArea, maxArea].filter(
    (value) => value.trim().length > 0,
  ).length;

  function resetFilters() {
    setProvince('');
    setWard('');
    setMinRent('');
    setMinArea('');
    setMaxArea('');
    setSort('newest');
    setPage(1);
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-6xl px-5 py-6 lg:px-8">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Kasio" className="inline-flex items-center no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kasio-logo-ngang.svg" alt="Kasio" className="h-9 w-auto" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="border-brand bg-brand hover:bg-brand-hover inline-flex h-10 items-center rounded-lg border px-4 text-sm font-semibold text-white no-underline transition-colors"
          >
            Đăng nhập
          </Link>
        </div>
      </header>

      <PageHeader
        title="Tìm phòng trọ"
        description="Tin đăng đã được duyệt, cập nhật từ các chủ trọ trên Kasio."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      <Section
        title="Bộ lọc"
        description="Lọc theo khu vực, giá và diện tích. Tin phù hợp bộ lọc được ưu tiên hiển thị trước, sau đó đến các tin còn lại."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <VietnamAddressFields
            idPrefix="market"
            className="contents"
            province={province}
            ward={ward}
            required={false}
            onChange={(patch) => {
              if (patch.province !== undefined) {
                setProvince(patch.province);
                setWard('');
              }
              if (patch.ward !== undefined) setWard(patch.ward);
              setPage(1);
            }}
          />
          <Field id="market-min-rent" label="Giá từ">
            <MoneyInput
              id="market-min-rent"
              value={minRent}
              onChange={(value) => {
                setMinRent(value);
                setPage(1);
              }}
              placeholder="0"
            />
          </Field>
          <Field id="market-min-area" label="Diện tích từ (m²)">
            <Input
              id="market-min-area"
              type="number"
              min="0"
              value={minArea}
              onChange={(event) => {
                setMinArea(event.target.value);
                setPage(1);
              }}
              placeholder="VD: 20"
            />
          </Field>
          <Field id="market-max-area" label="Diện tích đến (m²)">
            <Input
              id="market-max-area"
              type="number"
              min="0"
              value={maxArea}
              onChange={(event) => {
                setMaxArea(event.target.value);
                setPage(1);
              }}
              placeholder="VD: 40"
            />
          </Field>
          <Field id="market-sort" label="Sắp xếp">
            <SimpleSelect
              id="market-sort"
              value={sort}
              onValueChange={setSort}
              options={SORTS}
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="ghost" icon={<RotateCcwIcon className="size-3.5" />} onClick={resetFilters} disabled={filterCount === 0}>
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
          <span className="text-ink-muted text-[12.5px]">
            {filterCount > 0 ? `${filterCount} bộ lọc đang áp dụng.` : 'Chưa áp dụng bộ lọc nào.'}
            {listings
              ? filterCount > 0
                ? ` ${listings.totalCount} tin đăng — tin phù hợp ưu tiên hiển thị trước.`
                : ` ${listings.totalCount} tin đăng.`
              : ''}
          </span>
        </div>
      </Section>

      {loading && !listings ? (
        <Loading label="Đang tìm tin đăng…" />
      ) : !listings || listings.items.length === 0 ? (
        <EmptyState
          title="Chưa có tin đăng"
          body="Hiện chưa có tin đăng nào trên marketplace. Vui lòng quay lại sau."
        />
      ) : (
        <>
          <div
            aria-busy={loading}
            className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'pointer-events-none opacity-60' : ''}`}
          >
            {listings.items.map((listing) => (
              <button
                key={listing.id}
                type="button"
                className="border-line bg-surface hover:border-brand/40 flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-colors"
                onClick={() => setSelectedId(listing.id)}
              >
                <div className="bg-surface-alt border-line aspect-[4/3] w-full overflow-hidden border-b">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      listing.coverPhotoUrl
                        ? assetUrl(listing.coverPhotoUrl)
                        : '/kasio-default-nha-tro.svg'
                    }
                    alt={listing.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="line-clamp-2 flex-1 text-[15px] font-semibold">{listing.title}</h3>
                    {filterCount > 0 && listing.matchesFilter ? (
                      <span className="bg-success-soft text-success shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
                        Phù hợp bộ lọc
                      </span>
                    ) : null}
                  </div>
                  <p className="text-ink-muted text-xs">
                    {listing.propertyName} · {listing.ward}, {listing.province}
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-2">
                    <strong className="text-brand text-lg tabular-nums">
                      {formatMoney(listing.rent)}
                    </strong>
                    <span className="text-ink-muted text-xs tabular-nums">
                      {formatNumber(listing.area)} m²
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {listing.amenities.slice(0, 3).map((amenity) => (
                      <span
                        key={amenity}
                        className="bg-surface-alt text-ink-muted rounded-full px-2 py-0.5 text-[10.5px]"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <Pager
            page={page}
            totalPages={Math.max(1, listings.totalPages)}
            onChange={setPage}
            disabled={loading}
          />
        </>
      )}

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => (!open ? setSelectedId(null) : undefined)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          {detailLoading ? (
            <Loading label="Đang tải tin…" />
          ) : detailError ? (
            <ErrorNote message={messageOf(detailError)} />
          ) : detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.title}</DialogTitle>
                <DialogDescription>
                  {detail.propertyName} · {detail.ward}, {detail.province}
                </DialogDescription>
              </DialogHeader>

              <div className="border-line overflow-hidden rounded-xl border">
                {detail.photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-3">
                    {detail.photos.map((photo, index) => (
                      <button
                        key={photo}
                        type="button"
                        onClick={() => setPhotoIndex(index)}
                        className="border-line aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl border"
                        aria-label={`Xem ảnh ${index + 1} của ${detail.title}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={assetUrl(photo)}
                          alt={detail.title}
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-surface-alt aspect-[16/9] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/kasio-default-nha-tro.svg"
                      alt={detail.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="border-line bg-surface-alt/55 flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <strong className="text-brand text-xl tabular-nums">
                    {formatMoney(detail.rent)}
                  </strong>
                  <span className="text-ink-muted text-sm tabular-nums">
                    {formatNumber(detail.area)} m² · cọc {formatMoney(detail.deposit)}
                  </span>
                  <Badge tone="ok">Đã duyệt</Badge>
                </div>

                <p className="text-ink-soft text-sm whitespace-pre-line">{detail.description}</p>

                <div className="text-ink-muted flex flex-col gap-1 text-xs">
                  <span>
                    Địa chỉ: {detail.address ?? `${detail.ward}, ${detail.province}`}
                  </span>
                  <span>Đăng ngày {formatDate(detail.publishedAt)}</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {detail.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="border-line bg-surface text-ink-muted rounded-full border px-2.5 py-1 text-xs"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>

              <Section title="Gửi yêu cầu xem phòng">
                {requestSent ? (
                  <p className="text-success text-sm">
                    Đã gửi yêu cầu. Chủ trọ sẽ liên hệ với bạn.
                  </p>
                ) : (
                  <form className="grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={submitViewingRequest}>
                    <fieldset disabled={requestBusy} className="contents">
                    <Field id="viewing-name" label="Họ tên" required error={fieldError(requestFields, 'Name')}>
                      <Input
                        id="viewing-name"
                        value={seekerName}
                        onChange={(event) => setSeekerName(event.target.value)}
                        placeholder="VD: Nguyễn Văn An"
                        required
                      />
                    </Field>
                    <Field
                      id="viewing-phone"
                      label="Số điện thoại"
                      required
                      error={fieldError(requestFields, 'Phone')}
                    >
                      <Input
                        id="viewing-phone"
                        value={seekerPhone}
                        onChange={(event) => setSeekerPhone(event.target.value)}
                        placeholder="VD: 0901 234 567"
                        inputMode="tel"
                        required
                      />
                    </Field>
                    <Field
                      id="viewing-time"
                      label="Thời gian mong muốn"
                      hint="Chỉ chọn thời điểm sau hiện tại."
                      error={desiredAtError ?? fieldError(requestFields, 'DesiredAt')}
                    >
                      <Input
                        id="viewing-time"
                        type="datetime-local"
                        min={minDesiredAt || undefined}
                        value={desiredAt}
                        onChange={(event) => {
                          setDesiredAt(event.target.value);
                          setDesiredAtError(null);
                        }}
                        onInvalid={(event) => {
                          if (event.currentTarget.validity.rangeUnderflow) {
                            event.preventDefault();
                            setDesiredAtError('Thời gian mong muốn phải ở tương lai.');
                          }
                        }}
                      />
                    </Field>
                    <Field id="viewing-message" label="Lời nhắn" className="sm:col-span-2">
                      <Textarea
                        id="viewing-message"
                        rows={2}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder="VD: Tôi muốn xem phòng vào cuối tuần, buổi chiều."
                      />
                    </Field>
                    <FormError
                      error={requestError}
                      labels={{
                        Name: 'Họ tên',
                        Phone: 'Số điện thoại',
                        DesiredAt: 'Thời gian mong muốn',
                        Message: 'Lời nhắn',
                      }}
                      className="sm:col-span-2"
                    />

                    <div className="sm:col-span-2">
                      <Button
                        type="submit"
                        loading={requestBusy}
                        disabled={!seekerName.trim() || !seekerPhone.trim()}
                        className="w-full sm:w-auto"
                      >
                        Gửi yêu cầu
                      </Button>
                    </div>
                    </fieldset>
                  </form>
                )}
              </Section>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ImageLightbox
        images={detail?.photos ?? []}
        open={photoIndex !== null}
        index={photoIndex ?? 0}
        title={detail?.title}
        onOpenChange={(open) => {
          if (!open) setPhotoIndex(null);
        }}
      />

      <footer className="text-ink-muted mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs">
        <span>Kasio — nền tảng quản lý và cho thuê phòng trọ.</span>
      </footer>
    </div>
  );
}

function toDateTimeLocalValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

