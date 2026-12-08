'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { API_BASE, messageOf } from '@/api/client';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import {
  Button,
  ErrorNote,
  Field,
  Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';

type LoginMode = 'password' | 'otp';

export function LoginView() {
  const { status, user, login, requestRenterOtp, loginWithOtp } = useAuth();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<LoginMode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(homePathFor(user));
    }
  }, [status, user, router]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const timeline = gsap.timeline({ defaults: { ease: 'expo.out' } });
      timeline
        .from(root.querySelector('.login-wordmark'), { y: 10, opacity: 0, duration: 0.5 })
        .from(root.querySelector('.login-claim'), { y: 16, opacity: 0, duration: 0.6 }, 0.08)
        .from(root.querySelector('.login-body'), { y: 10, opacity: 0, duration: 0.45 }, 0.18)
        .from(root.querySelector('.login-form'), { y: 12, opacity: 0, duration: 0.5 }, 0.12);
    });

    return () => mm.revert();
  }, []);

  if (status === 'authenticated') {
    return null;
  }

  const isOtp = mode === 'otp';
  const canSubmit = isOtp
    ? Boolean(email.trim()) && (!otpSent || code.trim().length === 6)
    : Boolean(email.trim() && password);

  function switchMode(next: LoginMode) {
    if (busy || next === mode) {
      return;
    }

    setMode(next);
    setError(null);
    setNotice('');
    setPassword('');
    setCode('');
    setOtpSent(false);
    setCooldown(0);
  }

  async function sendOtp() {
    const info = await requestRenterOtp(email.trim());
    setOtpSent(true);
    setCode('');
    setCooldown(info.resendAfterSeconds || 60);
    setNotice(
      'Nếu email thuộc tài khoản khách thuê, mã OTP đã được gửi. Kiểm tra cả mục Spam.',
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      if (!isOtp) {
        await login(email.trim(), password);
        return;
      }

      if (!otpSent) {
        await sendOtp();
        return;
      }

      await loginWithOtp(email.trim(), code.trim());
    } catch (loginError) {
      setError(loginError);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError(null);

    try {
      await sendOtp();
    } catch (resendError) {
      setError(resendError);
    } finally {
      setBusy(false);
    }
  }

  function changeEmail() {
    setOtpSent(false);
    setCode('');
    setNotice('');
    setCooldown(0);
  }

  return (
    <div
      ref={rootRef}
      className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(320px,1.02fr)_minmax(360px,0.98fr)]"
    >
      <section className="bg-rail text-rail-ink flex flex-col gap-6 px-6 py-7 lg:px-16 lg:py-16">
        <p className="login-wordmark text-[28px] font-semibold tracking-[-0.03em] text-white">
          Kasio<span className="text-[#6fbf9a]">.</span>
        </p>
        <p className="login-claim mt-[8vh] text-[34px] leading-[1.08] font-semibold tracking-[-0.035em] text-white lg:mt-[20vh] lg:text-[46px]">
          Bàn giao nhà trọ,
          <br />
          một lần nhập.
        </p>
        <p className="login-body max-w-[40ch] text-[14.5px] text-[#b7c4bc]">
          Nhà trọ, cơ sở và tài khoản chủ trọ được tạo cùng lúc. Khách thuê đăng nhập bằng mã OTP
          gửi tới email nhận hợp đồng.
        </p>
        <dl className="mt-auto grid gap-1.5 border-t border-white/12 pt-3.5">
          <div className="flex items-baseline gap-3">
            <dt className="text-[10.5px] tracking-[0.1em] text-[#8b9a91] uppercase">API</dt>
            <dd className="font-mono text-xs text-[#c9d5cd]">{API_BASE}</dd>
          </div>
        </dl>
      </section>

      <section className="bg-bg flex items-center justify-center px-5 pt-7 pb-12 lg:p-10">
        <form className="login-form flex w-full max-w-[380px] flex-col gap-1" onSubmit={submit} noValidate>
          <h1 className="text-2xl tracking-[-0.02em]">Đăng nhập</h1>
          <p className="text-ink-muted mt-1 mb-4">
            {isOtp
              ? 'Khách thuê nhận mã OTP qua email, không dùng mật khẩu.'
              : 'Dùng tài khoản chủ trọ, nhân sự hoặc quản trị viên.'}
          </p>

          <div className="border-line bg-surface mb-4 grid grid-cols-2 gap-1 rounded-xl border p-1">
            <button
              type="button"
              className={cn(
                'h-9 cursor-pointer rounded-lg border-0 text-[12.5px] font-semibold transition-colors',
                mode === 'password'
                  ? 'bg-bg text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink bg-transparent',
              )}
              onClick={() => switchMode('password')}
              disabled={busy}
            >
              Chủ trọ / Nhân sự
            </button>
            <button
              type="button"
              className={cn(
                'h-9 cursor-pointer rounded-lg border-0 text-[12.5px] font-semibold transition-colors',
                mode === 'otp'
                  ? 'bg-bg text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink bg-transparent',
              )}
              onClick={() => switchMode('otp')}
              disabled={busy}
            >
              Khách thuê
            </button>
          </div>

          {error ? <ErrorNote message={messageOf(error)} /> : null}

          {notice ? (
            <p className="border-brand/25 bg-brand/5 text-ink-soft mb-3 rounded-lg border px-3 py-2 text-[12.5px] leading-relaxed">
              {notice}
            </p>
          ) : null}

          <Field id="login-email" label="Email" required>
            <Input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ban@nhatro.vn"
              disabled={busy || (isOtp && otpSent)}
            />
          </Field>

          {isOtp ? (
            otpSent ? (
              <>
                <Field
                  id="login-otp"
                  label="Mã OTP"
                  hint="Mã gồm 6 chữ số, hiệu lực 5 phút."
                  required
                >
                  <Input
                    id="login-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                  />
                </Field>

                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    className="text-brand cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold underline underline-offset-[3px]"
                    onClick={changeEmail}
                    disabled={busy}
                  >
                    Đổi email
                  </button>
                  <button
                    type="button"
                    className="text-ink-muted hover:text-ink cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => void resend()}
                    disabled={busy || cooldown > 0}
                  >
                    {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : 'Gửi lại mã'}
                  </button>
                </div>
              </>
            ) : (
              <p className="text-ink-muted mb-3 text-[12.5px] leading-relaxed">
                Nhập email đã nhận lời mời hợp đồng. Kasio sẽ gửi mã đăng nhập 6 chữ số.
              </p>
            )
          ) : (
            <Field id="login-password" label="Mật khẩu" required>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
          )}

          <Button type="submit" disabled={busy || !canSubmit} className="w-full">
            {busy
              ? 'Đang xử lý…'
              : isOtp
                ? otpSent
                  ? 'Đăng nhập bằng OTP'
                  : 'Gửi mã OTP'
                : 'Đăng nhập'}
          </Button>

          <details className="border-line text-ink-muted mt-5 border-t pt-3.5 text-[12.5px]">
            <summary className="text-ink-soft cursor-pointer font-semibold">Tài khoản dev</summary>
            <ul className="mt-2.5 grid list-none gap-2 p-0">
              <li className="flex flex-wrap items-baseline gap-1.5">
                <code>admin@gmail.com</code> / <code>admin</code>
                <span className="text-faint">platform admin</span>
              </li>
              <li className="flex flex-wrap items-baseline gap-1.5">
                <code>owner@kasio.local</code> / <code>123456</code>
                <span className="text-faint">chủ trọ demo</span>
              </li>
              <li className="flex flex-wrap items-baseline gap-1.5">
                <code>manager@kasio.local</code> / <code>123456</code>
                <span className="text-faint">quản lý</span>
              </li>
              <li className="flex flex-wrap items-baseline gap-1.5">
                <code>renter@kasio.local</code> / <code>123456</code>
                <span className="text-faint">khách thuê · OTP qua Mailpit :8025</span>
              </li>
            </ul>
          </details>
        </form>
      </section>
    </div>
  );
}
