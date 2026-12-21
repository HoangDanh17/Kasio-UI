'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { api, messageOf } from '@/api/client';
import { notify } from '@/lib/toast';
import type { LeaseResponse } from '@/api/types';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import {
  Badge,
  Button,
  ErrorNote,
  PageHeader,
  Section,
} from '@/components/ui';
import { formatDateOnly, formatMoney } from '@/lib/format';
import { LEASE_STATUS } from '@/lib/status';

export function LeaseConfirmView() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token') ?? '';
  const { status, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [lease, setLease] = useState<LeaseResponse | null>(null);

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
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-5 py-8 lg:py-12">
      <Link href="/" className="mb-8 text-2xl font-semibold tracking-[-0.02em] no-underline">
        Kasio<span className="text-brand">.</span>
      </Link>

      <PageHeader
        title={lease ? 'Hợp đồng đã được xác nhận' : 'Xác nhận hợp đồng thuê'}
        description={
          lease
            ? 'Hợp đồng đã chuyển sang trạng thái đang hiệu lực. Phòng được ghi nhận đang thuê.'
            : 'Mở link trong email của chủ trọ và xác nhận. Sau khi xác nhận, bạn sẽ tạo mật khẩu đăng nhập.'
        }
      />

      {!lease && !token ? (
        <ErrorNote message="Link xác nhận thiếu token. Mở lại link đầy đủ trong email của chủ trọ." />
      ) : null}

      {error ? <ErrorNote message={messageOf(error)} /> : null}

      {lease ? (
        <>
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

          <div className="flex flex-wrap items-center gap-3">
            <Link
              className={buttonVariants({ className: 'h-10 px-4 text-[13.5px] font-semibold' })}
              href={signedInTarget}
            >
              {status === 'authenticated' ? 'Vào Kasio' : 'Đăng nhập'}
            </Link>
            <p className="text-ink-muted text-xs">
              Đăng nhập bằng email người thuê và mật khẩu vừa tạo, hoặc dùng mã OTP gửi tới hộp thư.
            </p>
          </div>
        </>
      ) : token ? (
        <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
          <Section
            title="Xác nhận hợp đồng"
            description="Bằng cách xác nhận, bạn đồng ý với nội dung hợp đồng trong email. Tài khoản khách thuê sẽ được tạo hoặc liên kết với email này."
          >
            <p className="text-ink-muted text-[13px] leading-relaxed">
              Sau khi xác nhận, bạn sẽ được chuyển đến bước tạo mật khẩu đăng nhập. Chỉ cần nhập
              mật khẩu và nhập lại mật khẩu để hoàn tất.
            </p>
          </Section>

          <div className="flex flex-col items-start gap-2 pt-1.5 lg:flex-row lg:items-center lg:gap-4">
            <Button type="submit" disabled={busy || !token}>
              {busy ? 'Đang xác nhận…' : 'Xác nhận hợp đồng'}
            </Button>
            <p className="text-ink-muted text-xs">
              Xác nhận trên web không phải chữ ký số có giá trị pháp lý.
            </p>
          </div>
        </form>
      ) : null}
    </div>
  );
}
