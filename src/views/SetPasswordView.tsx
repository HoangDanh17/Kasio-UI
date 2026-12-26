'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { ApiError, api, messageOf } from '@/api/client';
import { FormError } from '@/components/FormError';
import { PasswordInput } from '@/components/PasswordInput';
import {
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Loading,
  PageHeader,
  Section,
} from '@/components/ui';
import type { PasswordSetupInfo } from '@/api/types';
import { formatDateTime } from '@/lib/format';
import { meetsPasswordPolicy, PASSWORD_HINT } from '@/lib/password';

export function SetPasswordView() {
  const params = useSearchParams();
  const token = (params.get('token') ?? '').trim();
  const [info, setInfo] = useState<PasswordSetupInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    if (!token) {
      setLoadError(new Error('Thiếu mã xác thực trong liên kết tạo mật khẩu.'));
      setLoading(false);
      return;
    }

    try {
      setInfo(
        await api<PasswordSetupInfo>(
          `/api/auth/password-setup/${encodeURIComponent(token)}`,
          {},
          { auth: false },
        ),
      );
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!meetsPasswordPolicy(password)) {
      setFormError(new ApiError(400, PASSWORD_HINT));
      return;
    }

    if (password !== confirmPassword) {
      setFormError(new ApiError(400, 'Mật khẩu nhập lại không khớp.'));
      return;
    }

    setBusy(true);
    setFormError(null);

    try {
      await api(
        '/api/auth/password-setup',
        {
          method: 'POST',
          body: JSON.stringify({ token, password, confirmPassword }),
        },
        { auth: false },
      );
      setDone(true);
    } catch (error) {
      setFormError(error);
    } finally {
      setBusy(false);
    }
  }

  const fields = formError instanceof ApiError ? formError.fields : undefined;

  return (
    <div className="bg-bg min-h-dvh">
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 lg:py-12">
        <Link href="/" aria-label="Kasio" className="mb-8 inline-flex items-center no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kasio-logo-ngang.svg" alt="Kasio" className="h-10 w-auto" />
        </Link>

        <PageHeader
          title="Tạo mật khẩu đăng nhập"
          description="Nhập mật khẩu mới và nhập lại để kích hoạt tài khoản của bạn."
        />

        {loading ? <Loading label="Đang kiểm tra liên kết…" /> : null}
        {loadError ? <ErrorNote message={messageOf(loadError)} onRetry={() => void load()} /> : null}

        {!loading && !loadError && !info && !done ? (
          <Section title="Liên kết không hợp lệ">
            <EmptyState
              title="Không tìm thấy yêu cầu tạo mật khẩu"
              body="Liên kết có thể đã hết hạn hoặc đã được sử dụng. Liên hệ chủ trọ để được gửi lại."
            />
          </Section>
        ) : null}

        {done ? (
          <Section title="Tạo mật khẩu thành công">
            <p className="text-ink-soft text-[13.5px]">
              Tài khoản đã sẵn sàng. Đăng nhập bằng email và mật khẩu vừa tạo.
            </p>
            <Link className="text-brand mt-3 inline-block text-sm font-semibold" href="/login">
              Đi tới đăng nhập
            </Link>
          </Section>
        ) : null}

        {!loading && !done && info ? (
          <Section
            title={`Xin chào ${info.fullName}`}
            description={`Tài khoản: ${info.email} · Liên kết hết hạn ${formatDateTime(info.expiresAt)}`}
          >
            <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
              <fieldset disabled={busy} className="contents">
              <Field
                id="setup-password"
                label="Mật khẩu"
                required
                hint={PASSWORD_HINT}
                error={fields?.Password?.[0]}
              >
                <PasswordInput
                  id="setup-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ví dụ: Kasio@2026"
                />
              </Field>
              <Field
                id="setup-confirm-password"
                label="Nhập lại mật khẩu"
                required
                error={fields?.ConfirmPassword?.[0]}
              >
                <PasswordInput
                  id="setup-confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Nhập lại mật khẩu"
                />
              </Field>

              <FormError
                error={formError}
                labels={{
                  Password: 'Mật khẩu',
                  ConfirmPassword: 'Nhập lại mật khẩu',
                  'User.InvalidPasswordSetupToken': 'Liên kết',
                }}
              />

              <div className="pt-1.5">
                <Button
                  type="submit"
                  loading={busy}
                  disabled={!password || !confirmPassword}
                  className="w-full sm:w-auto"
                >
                  {busy ? 'Đang lưu mật khẩu…' : 'Tạo mật khẩu'}
                </Button>
              </div>
              </fieldset>
            </form>
          </Section>
        ) : null}
      </div>
    </div>
  );
}
