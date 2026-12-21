'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftIcon, DownloadIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { api, assetUrl, downloadAuthenticated, messageOf } from '@/api/client';
import type {
  ConditionItemPayload,
  ConditionLevel,
  ConditionReportResponse,
  LeaseResponse,
} from '@/api/types';
import { ImageLightbox } from '@/components/ImageLightbox';
import { ImageUploadField } from '@/components/ImageUploader';
import {
  Badge,
  Button,
  ErrorNote,
  Field,
  Loading,
  PageHeader,
  Section,
  SimpleSelect,
  Textarea,
} from '@/components/ui';
import { formatDateOnly, formatDateTime } from '@/lib/format';
import { notify } from '@/lib/toast';
import {
  CONDITION_LEVEL,
  CONDITION_LEVEL_OPTIONS,
  CONDITION_REPORT_STATUS,
  CONDITION_REPORT_TYPE,
  LEASE_STATUS,
} from '@/lib/status';

type DraftItem = {
  area: string;
  condition: ConditionLevel;
  note: string;
  photos: string[];
};

export function ConditionReportView({
  leaseId,
  viewer,
}: {
  leaseId: string;
  viewer: 'owner' | 'renter';
}) {
  const [lease, setLease] = useState<LeaseResponse | null>(null);
  const [reports, setReports] = useState<ConditionReportResponse[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [items, setItems] = useState<DraftItem[]>([]);

  const load = useCallback(async () => {
    setError(null);

    try {
      const [currentLease, currentReports] = await Promise.all([
        api<LeaseResponse>(`/api/leases/${leaseId}`),
        api<ConditionReportResponse[]>(`/api/condition-reports?leaseId=${leaseId}`),
      ]);

      setLease(currentLease);
      setReports(currentReports);
    } catch (loadError) {
      setError(loadError);
    }
  }, [leaseId]);

  useEffect(() => {
    void load();
  }, [load]);

  function startEditing(report: ConditionReportResponse) {
    setEditingId(report.id);
    setNote(report.note ?? '');
    setItems(
      report.items.map((item) => ({
        area: item.area,
        condition: item.condition,
        note: item.note ?? '',
        photos: item.photos.map((photo) => photo.url),
      })),
    );
    setActionError(null);
  }

  function stopEditing() {
    setEditingId(null);
    setActionError(null);
  }

  async function createReport(type: 'CheckIn' | 'CheckOut') {
    setBusy(true);
    setActionError(null);

    try {
      const report = await api<ConditionReportResponse>('/api/condition-reports', {
        method: 'POST',
        body: JSON.stringify({ leaseId, type, note: null, items: null }),
      });

      await load();
      notify.created('Đã tạo biên bản hiện trạng');
      startEditing(report);
    } catch (createError) {
      setActionError(createError);
      notify.error(messageOf(createError));
    } finally {
      setBusy(false);
    }
  }

  async function saveReport(submit: boolean) {
    if (!editingId) return;

    setBusy(true);
    setActionError(null);

    try {
      const payload: { note: string | null; items: ConditionItemPayload[] } = {
        note: note.trim() ? note.trim() : null,
        items: items.map((item) => ({
          area: item.area,
          condition: item.condition,
          note: item.note.trim() ? item.note.trim() : null,
          photoUrls: item.photos,
        })),
      };

      await api<ConditionReportResponse>(`/api/condition-reports/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (submit) {
        await api<ConditionReportResponse>(`/api/condition-reports/${editingId}/submit`, {
          method: 'POST',
        });
      }

      await load();
      stopEditing();
      notify.created(submit ? 'Đã gửi biên bản cho người thuê' : 'Đã lưu biên bản');
    } catch (saveError) {
      setActionError(saveError);
      notify.error(messageOf(saveError));
    } finally {
      setBusy(false);
    }
  }

  async function act(path: string, body?: unknown) {
    setBusy(true);
    setActionError(null);

    try {
      await api<ConditionReportResponse>(path, {
        method: 'POST',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      notify.updated('Đã cập nhật biên bản');
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf(reportId: string) {
    setActionError(null);

    try {
      await downloadAuthenticated(
        `/api/condition-reports/${reportId}/pdf`,
        `bien-ban-${reportId}.pdf`,
      );
    } catch (downloadError) {
      setActionError(downloadError);
    }
  }

  async function recordHandover() {
    setBusy(true);
    setActionError(null);

    try {
      await api<void>(`/api/leases/${leaseId}/handover`, { method: 'POST' });
      await load();
      notify.created('Đã ghi nhận bàn giao phòng');
    } catch (handoverError) {
      setActionError(handoverError);
      notify.error(messageOf(handoverError));
    } finally {
      setBusy(false);
    }
  }

  if (!lease && !error) {
    return <Loading label="Đang tải biên bản hiện trạng…" />;
  }

  if (!lease) {
    return <ErrorNote message={messageOf(error)} onRetry={() => void load()} />;
  }

  const backHref = viewer === 'owner' ? `/owner/leases/${leaseId}` : `/renter/leases/${leaseId}`;
  const checkIn = reports.find((report) => report.type === 'CheckIn');
  const checkOut = reports.find((report) => report.type === 'CheckOut');
  const canEdit = viewer === 'owner';
  const canHandover =
    viewer === 'owner'
    && !lease.handoverAt
    && checkIn !== undefined
    && checkIn.status !== 'Draft';

  return (
    <>
      <PageHeader
        title={`Biên bản phòng ${lease.roomCode ?? ''}`}
        description={`${lease.propertyName ?? ''} · ${lease.renterFullName} · trạng thái ${LEASE_STATUS[lease.status]?.label ?? lease.status}`}
        actions={
          <Link
            href={backHref}
            className="border-rail bg-rail inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-[#1a2620]"
          >
            <ArrowLeftIcon className="size-4" />
            Về hợp đồng
          </Link>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {viewer === 'owner' ? (
        <Section
          title="Tạo biên bản"
          description="Check-in trước khi bàn giao; check-out khi kết thúc thuê. Ảnh được ghi thời gian bởi server."
        >
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              disabled={busy || checkIn !== undefined}
              onClick={() => void createReport('CheckIn')}
            >
              {checkIn ? 'Đã có biên bản check-in' : 'Tạo biên bản check-in'}
            </Button>
            <Button
              variant="ghost"
              disabled={busy || checkOut !== undefined}
              onClick={() => void createReport('CheckOut')}
            >
              {checkOut ? 'Đã có biên bản check-out' : 'Tạo biên bản check-out'}
            </Button>
            {canHandover ? (
              <Button disabled={busy} onClick={() => void recordHandover()}>
                Ghi nhận bàn giao phòng
              </Button>
            ) : null}
          </div>
          {lease.handoverAt ? (
            <p className="text-ink-muted mt-3 text-[12.5px]">
              Đã bàn giao lúc {formatDateTime(lease.handoverAt)}.
            </p>
          ) : null}
        </Section>
      ) : null}

      {reports.length === 0 ? (
        <Section title="Chưa có biên bản">
          <p className="text-ink-muted text-[13px]">
            {viewer === 'owner'
              ? 'Tạo biên bản check-in trước khi bàn giao phòng.'
              : 'Chủ trọ chưa gửi biên bản hiện trạng.'}
          </p>
        </Section>
      ) : (
        reports.map((report) => (
          <ConditionReportCard
            key={report.id}
            report={report}
            viewer={viewer}
            busy={busy}
            editing={editingId === report.id}
            note={note}
            items={items}
            onNote={setNote}
            onItems={setItems}
            onEdit={() => startEditing(report)}
            onCancel={stopEditing}
            onSave={(submit) => void saveReport(submit)}
            onConfirm={() => void act(`/api/condition-reports/${report.id}/confirm`)}
            onDispute={(reason) =>
              void act(`/api/condition-reports/${report.id}/dispute`, { reason })
            }
            onForceLock={() => void act(`/api/condition-reports/${report.id}/force-lock`)}
            onAddendum={(addendum, photos) =>
              void act(`/api/condition-reports/${report.id}/addendum`, {
                note: addendum.trim() || null,
                photoUrls: photos,
              })
            }
            onPdf={() => void downloadPdf(report.id)}
          />
        ))
      )}
    </>
  );
}

function ConditionReportCard({
  report,
  viewer,
  busy,
  editing,
  note,
  items,
  onNote,
  onItems,
  onEdit,
  onCancel,
  onSave,
  onConfirm,
  onDispute,
  onForceLock,
  onAddendum,
  onPdf,
}: {
  report: ConditionReportResponse;
  viewer: 'owner' | 'renter';
  busy: boolean;
  editing: boolean;
  note: string;
  items: DraftItem[];
  onNote: (value: string) => void;
  onItems: (value: DraftItem[]) => void;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (submit: boolean) => void;
  onConfirm: () => void;
  onDispute: (reason: string) => void;
  onForceLock: () => void;
  onAddendum: (note: string, photos: string[]) => void;
  onPdf: () => void;
}) {
  const [disputeReason, setDisputeReason] = useState('');
  const [addendumOpen, setAddendumOpen] = useState(false);
  const [addendumNote, setAddendumNote] = useState('');
  const [addendumPhotos, setAddendumPhotos] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);
  const status = CONDITION_REPORT_STATUS[report.status];
  const editable = viewer === 'owner' && (report.status === 'Draft' || report.status === 'Disputed');

  return (
    <>
    <Section
      title={`${CONDITION_REPORT_TYPE[report.type]} · ${status.label}`}
      description={`Tạo ${formatDateTime(report.createdAt)}${report.submittedAt ? ` · gửi ${formatDateTime(report.submittedAt)}` : ''}${report.lockedAt ? ` · khóa ${formatDateTime(report.lockedAt)}` : ''}`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={status.tone}>{status.label}</Badge>
        {report.unconfirmedCheckout ? (
          <Badge tone="warn">Chốt sau 72 giờ (chưa xác nhận)</Badge>
        ) : null}
        <Button variant="ghost" className="h-8 px-2.5 text-[12.5px]" onClick={onPdf} disabled={busy}>
          <DownloadIcon className="size-4" />
          PDF
        </Button>
        {viewer === 'owner' && report.status === 'Locked' ? (
          <Button variant="ghost" className="h-8 px-2.5 text-[12.5px]" onClick={() => setAddendumOpen((open) => !open)} disabled={busy}>
            {addendumOpen ? 'Đóng phụ lục' : 'Bổ sung phụ lục'}
          </Button>
        ) : null}
        {editable ? (
          <Button variant="ghost" className="h-8 px-2.5 text-[12.5px]" onClick={onEdit} disabled={busy || editing}>
            Sửa biên bản
          </Button>
        ) : null}
        {viewer === 'renter' && report.status === 'PendingRenter' ? (
          <>
            <Button className="h-8 px-2.5 text-[12.5px]" onClick={onConfirm} disabled={busy}>
              Xác nhận
            </Button>
            <Button
              variant="danger"
              className="h-8 px-2.5 text-[12.5px]"
              onClick={() => onDispute(disputeReason)}
              disabled={busy}
            >
              Phản hồi
            </Button>
          </>
        ) : null}
        {viewer === 'owner' && report.type === 'CheckOut' && report.status === 'PendingRenter' ? (
          <Button variant="ghost" className="h-8 px-2.5 text-[12.5px]" onClick={onForceLock} disabled={busy}>
            Chốt sau 72 giờ
          </Button>
        ) : null}
      </div>

      {viewer === 'renter' && report.status === 'PendingRenter' ? (
        <Field id="condition-dispute" label="Nội dung phản hồi (nếu có)">
          <Textarea
            id="condition-dispute"
            rows={2}
            value={disputeReason}
            onChange={(event) => setDisputeReason(event.target.value)}
            placeholder="Mô tả điểm chưa đồng ý…"
          />
        </Field>
      ) : null}

      {report.renterDisputeReason ? (
        <p className="border-line text-ink-muted mb-3 rounded-lg border px-3.5 py-2.5 text-[13px]">
          Renter phản hồi: {report.renterDisputeReason}
        </p>
      ) : null}

      {editing ? (
        <div className="flex flex-col gap-4">
          <Field id="condition-note" label="Ghi chú chung">
            <Textarea
              id="condition-note"
              rows={3}
              value={note}
              onChange={(event) => onNote(event.target.value)}
              placeholder="Ghi chú về hiện trạng chung…"
            />
          </Field>

          {items.map((item, index) => (
            <div key={index} className="border-line rounded-xl border p-3.5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <strong className="text-[13px]">Khu vực {index + 1}</strong>
                <button
                  type="button"
                  aria-label="Xóa khu vực"
                  className="text-danger cursor-pointer border-0 bg-transparent p-1"
                  onClick={() => onItems(items.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2Icon className="size-4" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`condition-area-${index}`} label="Tên khu vực" required>
                  <input
                    id={`condition-area-${index}`}
                    value={item.area}
                    onChange={(event) => {
                      const next = [...items];
                      next[index] = { ...item, area: event.target.value };
                      onItems(next);
                    }}
                    className="border-line-strong bg-surface h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </Field>

                <Field id={`condition-level-${index}`} label="Tình trạng">
                  <SimpleSelect
                    value={item.condition}
                    onValueChange={(value) => {
                      const next = [...items];
                      next[index] = { ...item, condition: value as ConditionLevel };
                      onItems(next);
                    }}
                    options={CONDITION_LEVEL_OPTIONS}
                    placeholder="Chọn tình trạng"
                  />
                </Field>
              </div>

              <Field id={`condition-item-note-${index}`} label="Ghi chú khu vực">
                <Textarea
                  id={`condition-item-note-${index}`}
                  rows={2}
                  value={item.note}
                  onChange={(event) => {
                    const next = [...items];
                    next[index] = { ...item, note: event.target.value };
                    onItems(next);
                  }}
                  placeholder="Vết nứt, hư hỏng, thiếu vật dụng…"
                />
              </Field>

              <ImageUploadField
                value={item.photos}
                onChange={(photos) => {
                  const next = [...items];
                  next[index] = { ...item, photos };
                  onItems(next);
                }}
                max={10}
                disabled={busy}
                uploadUrl="/api/condition-reports/images"
                emptyHint="Chưa có ảnh. Ảnh biên bản sẽ được đóng dấu thời gian thêm vào file."
              />
            </div>
          ))}

          <div>
            <Button
              type="button"
              variant="ghost"
              disabled={busy || items.length >= 50}
              icon={<PlusIcon className="size-4" />}
              onClick={() => onItems([...items, { area: '', condition: 'Good', note: '', photos: [] }])}
            >
              Thêm khu vực
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => onSave(false)} disabled={busy}>
              Lưu nháp
            </Button>
            <Button type="button" onClick={() => onSave(true)} disabled={busy}>
              Lưu và gửi Renter
            </Button>
            <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
              Hủy sửa
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {report.note ? (
            <p className="text-ink-muted text-[13px] whitespace-pre-line">{report.note}</p>
          ) : null}

          {report.items.map((item) => (
            <div key={item.id} className="border-line rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{item.area}</strong>
                <Badge tone={CONDITION_LEVEL[item.condition].tone}>
                  {CONDITION_LEVEL[item.condition].label}
                </Badge>
              </div>
              {item.note ? (
                <p className="text-ink-muted mt-1 text-[13px] whitespace-pre-line">{item.note}</p>
              ) : null}
              {item.photos.length > 0 ? (
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {item.photos.map((photo, photoIndex) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() =>
                        setLightbox({
                          images: item.photos.map((entry) => entry.url),
                          index: photoIndex,
                          title: item.area,
                        })
                      }
                      className="border-line block aspect-[4/3] cursor-zoom-in overflow-hidden rounded-lg border"
                      aria-label={`Xem ảnh ${photoIndex + 1} của ${item.area}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={assetUrl(photo.url)}
                        alt={`${item.area} - ${formatDateOnly(photo.uploadedAt.slice(0, 10))}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}

          {report.addendumAt || report.addendumNote || report.addendumPhotoUrls.length > 0 ? (
            <div className="border-warn/40 bg-warn-soft/30 rounded-xl border p-3.5">
              <strong className="text-[13px]">Phụ lục bổ sung</strong>
              {report.addendumAt ? (
                <span className="text-ink-muted ml-2 text-xs">
                  {formatDateTime(report.addendumAt)}
                </span>
              ) : null}
              {report.addendumNote ? (
                <p className="text-ink-soft mt-1.5 text-[13px] whitespace-pre-line">
                  {report.addendumNote}
                </p>
              ) : null}
              {report.addendumPhotoUrls.length > 0 ? (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {report.addendumPhotoUrls.map((url, index) => (
                    <a
                      key={`${url}-${index}`}
                      href={assetUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="border-line block aspect-[4/3] overflow-hidden rounded-lg border"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={assetUrl(url)} alt={`Ảnh phụ lục ${index + 1}`} className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {viewer === 'owner' && report.status === 'Locked' && addendumOpen ? (
        <div className="border-line mt-4 flex flex-col gap-3 rounded-xl border p-3.5">
          <Field id={`addendum-note-${report.id}`} label="Nội dung phụ lục">
            <Textarea
              id={`addendum-note-${report.id}`}
              rows={2}
              value={addendumNote}
              onChange={(event) => setAddendumNote(event.target.value)}
              placeholder="Bổ sung thỏa thuận/ghi chú sau khi biên bản đã khóa…"
            />
          </Field>
          <ImageUploadField
            value={addendumPhotos}
            onChange={setAddendumPhotos}
            max={20}
            disabled={busy}
            uploadUrl="/api/condition-reports/images"
            emptyHint="Chưa có ảnh phụ lục."
          />
          <div>
            <Button
              type="button"
              disabled={busy || (!addendumNote.trim() && addendumPhotos.length === 0)}
              onClick={() => {
                onAddendum(addendumNote, addendumPhotos);
                setAddendumOpen(false);
                setAddendumNote('');
                setAddendumPhotos([]);
              }}
            >
              Lưu phụ lục
            </Button>
          </div>
        </div>
      ) : null}
    </Section>

    <ImageLightbox
      images={lightbox?.images ?? []}
      open={Boolean(lightbox)}
      index={lightbox?.index ?? 0}
      title={lightbox?.title}
      onOpenChange={(open) => {
        if (!open) setLightbox(null);
      }}
    />
    </>
  );
}
