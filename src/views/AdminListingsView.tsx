'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckIcon,
  EyeIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import { api, assetUrl, messageOf } from '@/api/client';
import type { PagedResponse, PlatformListingResponse } from '@/api/types';
import { FormError } from '@/components/FormError';
import { ImageLightbox } from '@/components/ImageLightbox';
import {
  Badge,
  Button,
  DateInput,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  PageHeader,
  Pager,
  Section,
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
import { formatDate, formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import { LISTING_STATUS } from '@/lib/status';
import { notify } from '@/lib/toast';

const PAGE_SIZE = 10;

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PendingReview', label: 'Chờ duyệt' },
  { value: 'Published', label: 'Đang hiển thị' },
  { value: 'Rejected', label: 'Bị từ chối' },
  { value: 'Closed', label: 'Đã gỡ' },
];

export function AdminListingsView() {
  const [listings, setListings] = useState<PagedResponse<PlatformListingResponse> | null>(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const [detail, setDetail] = useState<PlatformListingResponse | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState<PlatformListingResponse | null>(null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState<{
    listing: PlatformListingResponse;
    action: 'approve' | 'close' | 'reopen';
  } | null>(null);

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
      if (createdFrom) query.set('createdFrom', createdFrom);
      if (createdTo) query.set('createdTo', createdTo);

      setListings(
        await api<PagedResponse<PlatformListingResponse>>(
          `/api/platform/listings/manage?${query.toString()}`,
        ),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, createdFrom, createdTo, page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  async function approve(listing: PlatformListingResponse) {
    setBusy(true);
    setActionError(null);

    try {
      await api(`/api/platform/listings/${listing.id}/approve`, { method: 'POST' });
      notify.created('Đã duyệt tin đăng', { description: listing.current?.title ?? listing.pending?.title });
      setDetail(null);
      await load();
    } catch (approveError) {
      setActionError(approveError);
      notify.error(messageOf(approveError));
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    if (!rejecting) return;

    setBusy(true);
    setActionError(null);

    try {
      await api(`/api/platform/listings/${rejecting.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      });
      notify.updated('Đã từ chối tin đăng', { description: reason.trim() });
      setRejecting(null);
      setReason('');
      setDetail(null);
      await load();
    } catch (rejectError) {
      setActionError(rejectError);
      notify.error(messageOf(rejectError));
    } finally {
      setBusy(false);
    }
  }

  async function closeListing(listing: PlatformListingResponse) {
    setBusy(true);
    setActionError(null);

    try {
      await api(`/api/platform/listings/${listing.id}/close`, { method: 'POST' });
      notify.deleted('Đã gỡ tin khỏi marketplace', {
        description: listing.current?.title ?? listing.pending?.title,
      });
      setDetail(null);
      await load();
    } catch (closeError) {
      setActionError(closeError);
      notify.error(messageOf(closeError));
    } finally {
      setBusy(false);
    }
  }

  async function reopenListing(listing: PlatformListingResponse) {
    setBusy(true);
    setActionError(null);

    try {
      await api(`/api/platform/listings/${listing.id}/reopen`, { method: 'POST' });
      notify.updated('Đã đăng lại tin', {
        description: listing.current?.title ?? listing.pending?.title,
      });
      setDetail(null);
      await load();
    } catch (reopenError) {
      setActionError(reopenError);
      notify.error(messageOf(reopenError));
    } finally {
      setBusy(false);
    }
  }

  async function confirmAction() {
    if (!confirming) return;

    if (confirming.action === 'approve') {
      await approve(confirming.listing);
    } else if (confirming.action === 'close') {
      await closeListing(confirming.listing);
    } else {
      await reopenListing(confirming.listing);
    }

    setConfirming(null);
  }

  const detailRevision = detail?.pending ?? detail?.current ?? null;
  const detailPhotos = detailRevision?.photos.map((photo) => photo.url) ?? [];

  return (
    <>
      <PageHeader
        title="Quản lý tin đăng"
        description="Duyệt tin mới, xem bản cập nhật đang chờ, gỡ tin đã đăng và kiểm tra ai đăng tin."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      <Section
        title="Tin đăng toàn nền tảng"
        description={listings ? `${listings.totalCount} tin phù hợp bộ lọc.` : undefined}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <label className="relative block min-w-0 flex-1 sm:w-64 sm:flex-none">
              <span className="sr-only">Tìm tin đăng</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm theo tiêu đề tin…"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-ink-muted text-[11.5px] whitespace-nowrap">Từ ngày</span>
              <DateInput
                aria-label="Ngày đăng từ"
                value={createdFrom}
                max={createdTo || undefined}
                onChange={(event) => {
                  setCreatedFrom(event.target.value);
                  setPage(1);
                }}
                className="w-[145px]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-ink-muted text-[11.5px] whitespace-nowrap">Đến ngày</span>
              <DateInput
                aria-label="Ngày đăng đến"
                value={createdTo}
                min={createdFrom || undefined}
                onChange={(event) => {
                  setCreatedTo(event.target.value);
                  setPage(1);
                }}
                className="w-[145px]"
              />
            </label>
            <Button
              variant="ghost"
              icon={<RotateCcwIcon className="size-3.5" />}
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setStatus('');
                setCreatedFrom('');
                setCreatedTo('');
                setPage(1);
              }}
              disabled={
                !search.trim() && !appliedSearch && !status && !createdFrom && !createdTo
              }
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
        <div className="border-line bg-surface-alt/60 mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border p-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={
                status === tab.value
                  ? 'bg-surface text-ink border-line rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold shadow-sm'
                  : 'text-ink-muted hover:text-ink rounded-lg border border-transparent px-3 py-1.5 text-[12.5px] font-semibold'
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && !listings ? (
          <Loading />
        ) : !listings || listings.items.length === 0 ? (
          <EmptyState title="Không có tin phù hợp" body="Thử đổi trạng thái hoặc từ khóa tìm kiếm." />
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:hidden">
              {listings.items.map((listing) => {
                const content = listing.pending ?? listing.current;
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
                          {listing.propertyName} · {listing.roomCode} · {listing.tenantName}
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <div className="text-ink-muted mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      <span className="text-ink font-semibold tabular-nums">
                        {formatMoney(content?.rent ?? 0)}/tháng
                      </span>
                      <span>{formatNumber(content?.area ?? 0)} m²</span>
                      <span>Đăng {formatDate(listing.createdAt)}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {listing.pending && listing.current ? (
                        <Badge tone="info">Có bản cập nhật</Badge>
                      ) : null}
                      {listing.tenantAutoApprove ? <Badge tone="ok">Tự duyệt</Badge> : null}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        className="h-8 flex-1 px-2 text-xs"
                        icon={<EyeIcon className="size-3.5" />}
                        onClick={() => setDetail(listing)}
                      >
                        Xem tin
                      </Button>
                      {listing.pending ? (
                        <Button
                          variant="create"
                          className="h-8 flex-1 px-2 text-xs"
                          icon={<CheckIcon className="size-3.5" />}
                          disabled={busy}
                          onClick={() => setConfirming({ listing, action: 'approve' })}
                        >
                          Duyệt
                        </Button>
                      ) : null}
                      {listing.status === 'Closed' ? (
                        <Button
                          variant="edit"
                          className="h-8 flex-1 px-2 text-xs"
                          icon={<RotateCcwIcon className="size-3.5" />}
                          disabled={busy}
                          onClick={() => setConfirming({ listing, action: 'reopen' })}
                        >
                          Đăng lại
                        </Button>
                      ) : (
                        <Button
                          variant="danger"
                          className="h-8 flex-1 px-2 text-xs"
                          icon={<XIcon className="size-3.5" />}
                          disabled={busy}
                          onClick={() => setConfirming({ listing, action: 'close' })}
                        >
                          Gỡ tin
                        </Button>
                      )}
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
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {listings.items.map((listing) => {
                  const content = listing.pending ?? listing.current;
                  const meta = LISTING_STATUS[listing.status];
                  const hasUpdate = Boolean(listing.pending && listing.current);

                  return (
                    <TableRow key={listing.id}>
                      <TableCell>
                        <span className="block max-w-[360px] truncate font-semibold" title={content?.title ?? 'Chưa có nội dung'}>
                          {content?.title ?? 'Chưa có nội dung'}
                        </span>
                        <span className="text-ink-muted block text-xs">
                          {listing.propertyName} · {listing.roomCode} · {listing.tenantName}
                        </span>
                        <span className="text-ink-muted block text-[11px]">
                          {listing.createdByFullName} · Đăng {formatDate(listing.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatMoney(content?.rent ?? 0)}
                        <span className="text-ink-muted block text-xs">
                          {formatNumber(content?.area ?? 0)} m²
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          {hasUpdate ? <Badge tone="info">Có bản cập nhật</Badge> : null}
                          {listing.tenantAutoApprove ? <Badge tone="ok">Tự duyệt</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            className="h-7 w-[86px] justify-center px-2 text-xs"
                            icon={<EyeIcon className="size-3.5" />}
                            onClick={() => setDetail(listing)}
                          >
                            Xem tin
                          </Button>
                          {listing.pending ? (
                            <Button
                              variant="create"
                              className="h-7 w-[86px] justify-center px-2 text-xs"
                              icon={<CheckIcon className="size-3.5" />}
                              disabled={busy}
                              onClick={() => setConfirming({ listing, action: 'approve' })}
                            >
                              Duyệt
                            </Button>
                          ) : null}
                          {listing.status === 'Closed' ? (
                            <Button
                              variant="edit"
                              className="h-7 w-[86px] justify-center px-2 text-xs"
                              icon={<RotateCcwIcon className="size-3.5" />}
                              disabled={busy}
                              onClick={() => setConfirming({ listing, action: 'reopen' })}
                            >
                              Đăng lại
                            </Button>
                          ) : (
                            <Button
                              variant="danger"
                              className="h-7 w-[86px] justify-center px-2 text-xs"
                              icon={<XIcon className="size-3.5" />}
                              disabled={busy}
                              onClick={() => setConfirming({ listing, action: 'close' })}
                            >
                              Gỡ tin
                            </Button>
                          )}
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

      <Dialog open={Boolean(detail)} onOpenChange={(open) => (!open ? setDetail(null) : undefined)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          {detail && detailRevision ? (
            <>
              <DialogHeader>
                <DialogTitle>{detailRevision.title}</DialogTitle>
                <DialogDescription>
                  {detail.propertyName} · {detail.roomCode} · {detail.tenantName}
                  {detail.tenantAutoApprove ? ' · nhà trọ bật tự duyệt' : ''}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={LISTING_STATUS[detail.status].tone}>
                  {LISTING_STATUS[detail.status].label}
                </Badge>
                {detail.pending && detail.current ? <Badge tone="info">Bản cập nhật chờ duyệt</Badge> : null}
                {detail.current ? <Badge>Bản công khai #{detail.current.revisionNo}</Badge> : null}
                {detail.pending ? <Badge tone="warn">Bản chờ duyệt #{detail.pending.revisionNo}</Badge> : null}
              </div>

              {detailPhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {detailPhotos.slice(0, 6).map((photo, index) => (
                    <button
                      key={photo}
                      type="button"
                      onClick={() => setPhotoIndex(index)}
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
                  { label: 'Giá thuê', value: `${formatMoney(detailRevision.rent)} / tháng` },
                  { label: 'Tiền cọc', value: formatMoney(detailRevision.deposit) },
                  { label: 'Diện tích', value: `${formatNumber(detailRevision.area)} m²` },
                  { label: 'Ẩn địa chỉ', value: detailRevision.addressHidden ? 'Có' : 'Không' },
                  { label: 'Người đăng', value: `${detail.createdByFullName} · ${detail.createdByEmail}` },
                  { label: 'Cập nhật gần nhất', value: formatDateTime(detail.updatedAt) },
                ].map((row) => (
                  <div key={row.label} className="border-line rounded-lg border px-3 py-2">
                    <dt className="text-ink-muted text-[10.5px] font-semibold uppercase tracking-[0.07em]">
                      {row.label}
                    </dt>
                    <dd className="mt-0.5 break-words font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <div>
                <p className="text-ink-soft mb-1 text-[12px] font-semibold">Mô tả</p>
                <p className="text-ink-muted text-[13px] whitespace-pre-line">{detailRevision.description}</p>
              </div>

              <div className="flex flex-wrap gap-1">
                {detailRevision.amenities.map((amenity) => (
                  <span key={amenity} className="bg-surface-alt text-ink-muted rounded-full px-2 py-0.5 text-[11px]">
                    {amenity}
                  </span>
                ))}
              </div>

              <div className="border-line flex flex-wrap justify-end gap-2 border-t pt-3">
                {detail.pending ? (
                  <>
                    <Button
                      variant="create"
                      icon={<CheckIcon className="size-4" />}
                      disabled={busy}
                      onClick={() => setConfirming({ listing: detail, action: 'approve' })}
                    >
                      Duyệt bản chờ
                    </Button>
                    <Button
                      variant="ghost"
                      icon={<XIcon className="size-4" />}
                      disabled={busy}
                      onClick={() => {
                        setRejecting(detail);
                        setReason('');
                      }}
                    >
                      Từ chối
                    </Button>
                  </>
                ) : null}
                {detail.status === 'Closed' ? (
                  <Button
                    variant="edit"
                    disabled={busy}
                    onClick={() => setConfirming({ listing: detail, action: 'reopen' })}
                  >
                    Đăng lại tin
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => setConfirming({ listing: detail, action: 'close' })}
                  >
                    Gỡ tin khỏi marketplace
                  </Button>
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {rejecting ? (
        <Dialog open onOpenChange={(open) => (!open ? setRejecting(null) : undefined)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Từ chối tin đăng</DialogTitle>
              <DialogDescription>
                Lý do được gửi lại cho chủ trọ để sửa tin.
              </DialogDescription>
            </DialogHeader>
            {actionError ? <FormError error={actionError} /> : null}
            <Field id="reject-reason" label="Lý do từ chối" required>
              <Textarea
                id="reject-reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ví dụ: ảnh mờ, thiếu thông tin liên hệ…"
                disabled={busy}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRejecting(null)} disabled={busy}>
                Hủy
              </Button>
              <Button
                variant="danger"
                loading={busy}
                disabled={!reason.trim()}
                onClick={() => void reject()}
              >
                Gửi lý do từ chối
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      <Dialog
        open={Boolean(confirming)}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirming?.action === 'close'
                ? 'Gỡ tin khỏi marketplace?'
                : confirming?.action === 'reopen'
                  ? 'Đăng lại tin đăng?'
                  : 'Duyệt tin đăng?'}
            </DialogTitle>
            <DialogDescription>
              {confirming?.action === 'close'
                ? 'Tin sẽ ngừng hiển thị với khách thuê. Chủ trọ hoặc admin có thể đăng lại sau.'
                : confirming?.action === 'reopen'
                  ? 'Tin sẽ hiển thị lại ngay với bản công khai đã duyệt trước đó.'
                  : 'Bản chờ duyệt sẽ trở thành bản công khai trên marketplace ngay sau khi duyệt.'}
            </DialogDescription>
          </DialogHeader>

          {confirming ? (
            <div className="border-line bg-surface-alt/60 rounded-xl border px-3.5 py-3 text-[13px]">
              <strong className="block">
                {confirming.listing.pending?.title ??
                  confirming.listing.current?.title ??
                  'Tin đăng'}
              </strong>
              <span className="text-ink-muted mt-1 block">
                {confirming.listing.propertyName} · {confirming.listing.roomCode} ·{' '}
                {confirming.listing.tenantName}
              </span>
            </div>
          ) : null}

          {actionError ? <FormError error={actionError} /> : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirming(null)} disabled={busy}>
              Hủy
            </Button>
            <Button
              variant={
                confirming?.action === 'close'
                  ? 'danger'
                  : confirming?.action === 'reopen'
                    ? 'edit'
                    : 'create'
              }
              loading={busy}
              onClick={() => void confirmAction()}
            >
              {confirming?.action === 'close'
                ? 'Gỡ tin'
                : confirming?.action === 'reopen'
                  ? 'Đăng lại'
                  : 'Duyệt tin'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ImageLightbox
        images={detailPhotos}
        open={photoIndex !== null}
        index={photoIndex ?? 0}
        title={detailRevision?.title}
        onOpenChange={(open) => {
          if (!open) setPhotoIndex(null);
        }}
      />
    </>
  );
}
