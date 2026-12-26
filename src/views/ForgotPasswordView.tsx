'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ArrowLeftIcon, MailIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import {
  Button,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  Section,
} from '@/components/ui';
import { notify } from '@/lib/toast';

export function ForgotPasswordView() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await api(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        },
        { auth: false },
      );
      setSent(true);
      notify.info('Đã gửi yêu cầu đặt lại mật khẩu', {
        description: 'Kiểm tra hộp thư của bạn, kể cả mục Spam.',
      });
    } catch (submitError) {
      setError(submitError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-bg min-h-dvh">
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 lg:py-12">
        <Link href="/" aria-label="Kasio" className="mb-8 inline-flex items-center no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kasio-logo-ngang.svg" alt="Kasio" className="h-10 w-auto" />
        </Link>

        <PageHeader
          title="Quên mật khẩu"
          description="Nhập email tài khoản để nhận liên kết tạo mật khẩu mới. Hỗ trợ chủ trọ, nhân sự, quản trị viên và khách thuê."
        />

        {error ? <ErrorNote message={messageOf(error)} /> : null}

        {sent ? (
          <Section title="Kiểm tra hộp thư">
            <div className="flex items-start gap-3">
              <span className="bg-brand-soft text-brand grid size-10 shrink-0 place-items-center rounded-xl">
                <MailIcon className="size-5" />
              </span>
              <div>
                <p className="text-ink-soft text-[13.5px] leading-relaxed">
                  Nếu email <strong>{email.trim()}</strong> thuộc một tài khoản Kasio đang hoạt
                  động, chúng tôi đã gửi liên kết đặt lại mật khẩu. Liên kết có hiệu lực 60 phút và
                  chỉ dùng được một lần.
                </p>
                <p className="text-ink-muted mt-2 text-xs">
                  Không thấy email? Kiểm tra mục Spam hoặc thử lại sau ít phút.
                </p>
              </div>
            </div>
            <Link
              className="text-brand mt-4 inline-flex items-center gap-2 text-sm font-semibold"
              href="/login"
            >
              <ArrowLeftIcon className="size-4" />
              Quay lại đăng nhập
            </Link>
          </Section>
        ) : (
          <Section title="Gửi yêu cầu đặt lại mật khẩu">
            <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
              <Field id="forgot-email" label="Email tài khoản" required>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ban@nhatro.vn"
                  disabled={busy}
                />
              </Field>

              <Button
                type="submit"
                loading={busy}
                disabled={!email.trim()}
                className="mt-2 w-full sm:w-auto"
              >
                {busy ? 'Đang gửi…' : 'Gửi liên kết đặt lại mật khẩu'}
              </Button>

              <Link
                className="text-brand mt-3 inline-flex items-center gap-2 text-sm font-semibold"
                href="/login"
              >
                <ArrowLeftIcon className="size-4" />
                Quay lại đăng nhập
              </Link>
            </form>
          </Section>
        )}
      </div>
    </div>
  );
}
