'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { api, downloadPublic, messageOf } from '@/api/client';
import { notify } from '@/lib/toast';
import type { LeaseConfirmPreviewResponse, LeaseResponse } from '@/api/types';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { LeaseDocumentPreview } from '@/components/LeaseDocumentPreview';
import {
  Badge,
  Button,
  ErrorNote,
  Loading,
  PageHeader,
  Section,
} from '@/components/ui';
import { formatDateOnly, formatMoney, formatNumber } from '@/lib/format';
import { LEASE_STATUS } from '@/lib/status';

export function LeaseConfirmView() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token') ?? '';
  const { status, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [lease, setLease] = useState<LeaseResponse | null>(null);
  const [preview, setPreview] = useState<LeaseConfirmPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<unknown>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<unknown>(null);

  const loadPreview = useCallback(async () => {
    if (!token) return;

    setPreviewLoading(true);
    setPreviewError(null);

    try {
      const result = await api<LeaseConfirmPreviewResponse>(
        `/api/leases/confirm/preview?token=${encodeURIComponent(token)}`,
        {},
        { auth: false },
      );
      setPreview(result);
    } catch (loadError) {
      setPreviewError(loadError);
    } finally {
      setPreviewLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (lease) return;
    void loadPreview();
  }, [lease, loadPreview]);

  async function downloadContractPdf() {
    if (!token) return;

    setDownloadingPdf(true);
    setDownloadError(null);

    try {
      await downloadPublic(
        `/api/leases/confirm/pdf?token=${encodeURIComponent(token)}`,
        'hop-dong-thue-phong.pdf',
      );
    } catch (downloadFailure) {
      setDownloadError(downloadFailure);
      notify.error(messageOf(downloadFailure));
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const confirmed = await api<LeaseResponse>(
        '/api/leases/confirm',
        { method: 'POST', body: JSON.stringify({ token }) },
        { auth: false },
      );
      notify.created('Đã xác nhận hợp đồng');

      try {
        await downloadPublic(
          `/api/leases/confirm/pdf?token=${encodeURIComponent(token)}`,
          'hop-dong-thue-phong.pdf',
        );
      } catch (downloadFailure) {
        notify.error(`Không tự động tải được hợp đồng PDF: ${messageOf(downloadFailure)}`);
      }

      if (confirmed.passwordSetupToken) {
        router.replace(
          `/set-password?token=${encodeURIComponent(confirmed.passwordSetupToken)}`,
        );
        return;
      }
      setLease(confirmed);
    } catch (submitError) {
      setError(submitError);
      notify.error(messageOf(submitError));
    } finally {
      setBusy(false);
    }
  }

  const signedInTarget = status === 'authenticated' ? homePathFor(user) : '/login';

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[980px] flex-col px-5 py-8 lg:py-12">
      <Link href="/" aria-label="Kasio" className="mb-8 inline-flex items-center no-underline">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kasio-logo-ngang.svg" alt="Kasio" className="h-10 w-auto" />
      </Link>

      <PageHeader
        title={lease ? 'Hợp đồng đã được xác nhận' : 'Xác nhận hợp đồng thuê'}
        description={
          lease
            ? 'Hợp đồng đã được xác nhận. Tiếp theo bạn cần xác nhận biên bản hiện trạng check-in và thanh toán kỳ đầu (1 tháng tiền thuê + tiền cọc) để hợp đồng có hiệu lực.'
            : 'Mở link trong email của chủ trọ, đọc kỹ toàn bộ nội dung hợp đồng bên dưới rồi xác nhận. Sau khi xác nhận, bạn sẽ tạo mật khẩu đăng nhập, sau đó xác nhận check-in và thanh toán kỳ đầu.'
        }
      />

      {!lease && !token ? (
        <ErrorNote message="Link xác nhận thiếu token. Mở lại link đầy đủ trong email của chủ trọ." />
      ) : null}

      {error ? <ErrorNote message={messageOf(error)} /> : null}

      {lease ? (
        <div className="flex flex-col gap-5">
          <Section title="Thông tin hợp đồng">
            <dl className="grid gap-3.5">
              {[
                {
                  label: 'Trạng thái',
                  value: (
                    <Badge tone={LEASE_STATUS[lease.status].tone}>
                      {LEASE_STATUS[lease.status].label}
                    </Badge>
                  ),
                },
                { label: 'Người thuê', value: `${lease.renterFullName} · ${lease.renterEmail}` },
                {
                  label: 'Thời hạn',
                  value: `${formatDateOnly(lease.startDate)} → ${formatDateOnly(lease.endDate)}`,
                },
                { label: 'Giá thuê', value: formatMoney(lease.rent) },
                { label: 'Tiền cọc', value: formatMoney(lease.deposit) },
                {
                  label: 'Thanh toán',
                  value: `${lease.billingCycle}, đến hạn ngày ${lease.paymentDueDay}`,
                },
                {
                  label: 'Việc cần làm',
                  value: 'Xác nhận biên bản check-in trước, sau đó thanh toán 1 tháng tiền thuê + tiền cọc. Hợp đồng chỉ có hiệu lực sau khi hoàn tất cả hai bước.',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 gap-1 lg:grid-cols-[160px_minmax(0,1fr)] lg:items-baseline"
                >
                  <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                    {row.label}
                  </dt>
                  <dd className="break-words">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {preview?.renderedBody ? (
            <LeaseDocumentPreview
              body={preview.renderedBody}
              values={{}}
              title={preview.templateName || 'Bản hợp đồng hoàn chỉnh'}
              hint="Nội dung hợp đồng đã điền đầy đủ"
            />
          ) : null}

          {downloadError ? <ErrorNote message={messageOf(downloadError)} /> : null}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              className={buttonVariants({ className: 'h-10 px-4 text-[13.5px] font-semibold' })}
              href={signedInTarget}
            >
              {status === 'authenticated' ? 'Vào Kasio' : 'Đăng nhập'}
            </Link>
            <Button
              variant="ghost"
              type="button"
              loading={downloadingPdf}
              disabled={!preview?.renderedBody}
              onClick={() => void downloadContractPdf()}
            >
              Tải hợp đồng PDF
            </Button>
            <p className="text-ink-muted text-xs">
              Đăng nhập bằng email người thuê và mật khẩu vừa tạo, hoặc dùng mã OTP gửi tới hộp
              thư. Vào trang hợp đồng để xem tiến độ check-in và thanh toán kỳ đầu.
            </p>
          </div>
        </div>
      ) : token ? (
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          {previewLoading && !preview ? (
            <Loading label="Đang tải nội dung hợp đồng…" />
          ) : null}

          {previewError ? (
            <ErrorNote
              message={messageOf(previewError)}
              onRetry={() => void loadPreview()}
            />
          ) : null}

          {preview ? (
            <>
              <Section title="Thông tin hợp đồng">
                <dl className="grid gap-3.5">
                  {[
                    {
                      label: 'Phòng',
                      value: [
                        preview.roomCode,
                        preview.roomArea ? `${formatNumber(preview.roomArea)} m²` : null,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    },
                    {
                      label: 'Cơ sở',
                      value: [preview.propertyName, preview.propertyAddress]
                        .filter(Boolean)
                        .join(' · '),
                    },
                    {
                      label: 'Bên cho thuê',
                      value: [preview.ownerFullName, preview.ownerPhone]
                        .filter(Boolean)
                        .join(' · '),
                    },
                    {
                      label: 'Bên thuê',
                      value: `${preview.renterFullName} · ${preview.renterEmail} · ${preview.renterPhone}`,
                    },
                    {
                      label: 'Thời hạn',
                      value: `${formatDateOnly(preview.startDate)} → ${formatDateOnly(preview.endDate)}`,
                    },
                    { label: 'Giá thuê', value: `${formatMoney(preview.rent)}/tháng` },
                    { label: 'Tiền cọc', value: formatMoney(preview.deposit) },
                    {
                      label: 'Thanh toán',
                      value: `${preview.billingCycle}, đến hạn ngày ${preview.paymentDueDay}`,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-1 gap-1 lg:grid-cols-[160px_minmax(0,1fr)] lg:items-baseline"
                    >
                      <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                        {row.label}
                      </dt>
                      <dd className="break-words">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </Section>

              {preview.renderedBody ? (
                <LeaseDocumentPreview
                  body={preview.renderedBody}
                  values={{}}
                  title={preview.templateName || 'Bản hợp đồng hoàn chỉnh'}
                  hint="Nội dung hợp đồng đã điền đầy đủ"
                />
              ) : (
                <ErrorNote message="Hợp đồng chưa có nội dung điều khoản chi tiết. Vui lòng liên hệ chủ trọ để bổ sung trước khi xác nhận." />
              )}
            </>
          ) : null}

          {downloadError ? <ErrorNote message={messageOf(downloadError)} /> : null}

          <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
            <Section
              title="Xác nhận hợp đồng"
              description="Bằng cách xác nhận, bạn đồng ý với toàn bộ nội dung hợp đồng ở trên. Tài khoản khách thuê sẽ được tạo hoặc liên kết với email này."
            >
              <p className="text-ink-muted text-[13px] leading-relaxed">
                Sau khi xác nhận, bạn sẽ được chuyển đến bước tạo mật khẩu đăng nhập. Hợp đồng chưa
                có hiệu lực ngay: bạn cần xác nhận biên bản hiện trạng check-in trước, sau đó thanh
                toán kỳ đầu gồm 1 tháng tiền thuê và tiền cọc. Khi đủ hai điều kiện, hợp đồng tự
                động có hiệu lực.
              </p>
            </Section>

            <div className="flex flex-col items-start gap-3 pt-1 lg:flex-row lg:items-center lg:gap-5">
              <Button
                type="submit"
                loading={busy}
                disabled={!token || previewLoading || Boolean(previewError) || !preview}
              >
                {busy ? 'Đang xác nhận…' : 'Xác nhận hợp đồng'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                loading={downloadingPdf}
                disabled={!preview?.renderedBody || previewLoading}
                onClick={() => void downloadContractPdf()}
              >
                Tải hợp đồng PDF
              </Button>
              <p className="text-ink-muted text-xs">
                Xác nhận trên web không phải chữ ký số có giá trị pháp lý. Hợp đồng PDF sẽ tự động
                được tải về sau khi xác nhận.
              </p>
            </div>
          </fieldset>
        </form>
      ) : null}
    </div>
  );
}
