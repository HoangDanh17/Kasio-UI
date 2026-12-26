'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, KeyRoundIcon, MailIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { messageOf } from '@/api/client';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import {
  Button,
  ErrorNote,
  Field,
  Input,
} from '@/components/ui';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { PasswordInput } from '@/components/PasswordInput';
import { notify } from '@/lib/toast';
import { cn } from '@/lib/utils';

type LoginMode = 'password' | 'otp';

export function LoginView() {
  const { status, user, login, requestRenterOtp, loginWithOtp } = useAuth();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<LoginMode>('password');
  const [renterMethod, setRenterMethod] = useState<'password' | 'otp' | null>(null);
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

  const isRenter = mode === 'otp';
  const isOtp = isRenter && renterMethod === 'otp';
  const canSubmit = isRenter && !renterMethod
    ? false
    : isOtp
      ? Boolean(email.trim()) && (!otpSent || code.trim().length === 6)
      : Boolean(email.trim() && password);

  function switchRenterMethod(next: 'password' | 'otp') {
    if (busy || next === renterMethod) {
      return;
    }

    setRenterMethod(next);
    setError(null);
    setNotice('');
    setPassword('');
    setCode('');
    setOtpSent(false);
    setCooldown(0);
  }

  function switchMode(next: LoginMode) {
    if (busy || next === mode) {
      return;
    }

    setMode(next);
    setRenterMethod(null);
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
    notify.info('Đã gửi mã OTP', { description: email.trim() });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      if (!isOtp) {
        await login(email.trim(), password);
        notify.created('Đăng nhập thành công');
        return;
      }

      if (!otpSent) {
        await sendOtp();
        return;
      }

      await loginWithOtp(email.trim(), code.trim());
      notify.created('Đăng nhập thành công');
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
        <Link
          href="/marketplace"
          className="login-wordmark w-fit no-underline transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kasio-logo-nen-toi.png" alt="Kasio" className="h-11 w-auto rounded-lg object-contain" />
        </Link>
        <p className="login-claim mt-[8vh] text-[34px] leading-[1.08] font-semibold tracking-[-0.035em] text-white lg:mt-[20vh] lg:text-[46px]">
          Bàn giao nhà trọ,
          <br />
          một lần nhập.
        </p>
        <p className="login-body max-w-[40ch] text-[14.5px] text-[#b7c4bc]">
          Nhà trọ, cơ sở và tài khoản chủ trọ được tạo cùng lúc. Khách thuê đăng nhập bằng mật
          khẩu hoặc mã OTP gửi tới email nhận hợp đồng.
        </p>
        <Link
          href="/marketplace"
          className="login-marketplace border-line-strong hover:border-ink-muted hover:bg-brand-soft mt-2 inline-flex w-fit items-center gap-2.5 rounded-xl border bg-white px-5 py-3.5 text-[14px] font-semibold text-[#12211a] no-underline shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white lg:mt-4"
        >
          Xem tin đăng marketplace
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="bg-bg flex items-center justify-center px-5 pt-7 pb-12 lg:p-10">
        <form className="login-form flex w-full max-w-[380px] flex-col gap-1" onSubmit={submit} noValidate>
          <h1 className="text-[30px] font-extrabold tracking-[-0.03em]">Đăng nhập</h1>
          <p className="text-ink-muted mt-1 mb-4">
            {isRenter
              ? renterMethod === 'otp'
                ? 'Khách thuê nhận mã OTP qua email để đăng nhập.'
                : renterMethod === 'password'
                  ? 'Khách thuê đăng nhập bằng email và mật khẩu được cấp.'
                  : 'Chọn cách đăng nhập dành cho khách thuê.'
              : 'Dùng tài khoản chủ trọ, nhân sự hoặc quản trị viên.'}
          </p>

          <fieldset disabled={busy} className="contents">
          <div className="border-line bg-surface mb-4 grid grid-cols-2 gap-1 rounded-xl border p-1">
            <button
              type="button"
              className={cn(
                'h-9 cursor-pointer rounded-lg border text-[12.5px] font-semibold transition-colors',
                mode === 'password'
                  ? 'border-line-strong bg-bg text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink border-transparent bg-transparent',
              )}
              onClick={() => switchMode('password')}
              disabled={busy}
            >
              Chủ trọ / Nhân sự
            </button>
            <button
              type="button"
              className={cn(
                'h-9 cursor-pointer rounded-lg border text-[12.5px] font-semibold transition-colors',
                mode === 'otp'
                  ? 'border-line-strong bg-bg text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink border-transparent bg-transparent',
              )}
              onClick={() => switchMode('otp')}
              disabled={busy}
            >
              Khách thuê
            </button>
          </div>

          {mode === 'otp' ? (
            <div className="mb-5 grid gap-2">
              <button
                type="button"
                className={cn(
                  'group flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all',
                  renterMethod === 'password'
                    ? 'border-info bg-info-soft ring-2 ring-info/15 shadow-sm'
                    : 'border-info/25 bg-info-soft/40 hover:border-info/50 hover:bg-info-soft/70',
                )}
                onClick={() => switchRenterMethod('password')}
                disabled={busy}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-lg transition-colors',
                    renterMethod === 'password'
                      ? 'bg-info text-white'
                      : 'bg-info-soft text-info',
                  )}
                >
                  <KeyRoundIcon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong
                    className={cn(
                      'block text-[13px]',
                      renterMethod === 'password' ? 'text-info' : 'text-ink',
                    )}
                  >
                    Đăng nhập bằng mật khẩu
                  </strong>
                  <span className="text-ink-muted mt-0.5 block text-[11px] leading-4">
                    Dùng mật khẩu được cấp cho tài khoản khách thuê.
                  </span>
                </span>
                {renterMethod === 'password' ? (
                  <span className="bg-info grid size-5 shrink-0 place-items-center rounded-full text-white">
                    <CheckIcon className="size-3" />
                  </span>
                ) : (
                  <ChevronRightIcon className="text-info size-4 shrink-0" />
                )}
              </button>

              <button
                type="button"
                className={cn(
                  'group flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all',
                  renterMethod === 'otp'
                    ? 'border-success bg-success-soft ring-2 ring-success/15 shadow-sm'
                    : 'border-success/25 bg-success-soft/40 hover:border-success/50 hover:bg-success-soft/70',
                )}
                onClick={() => switchRenterMethod('otp')}
                disabled={busy}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-lg transition-colors',
                    renterMethod === 'otp'
                      ? 'bg-success text-white'
                      : 'bg-success-soft text-success',
                  )}
                >
                  <MailIcon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong
                    className={cn(
                      'block text-[13px]',
                      renterMethod === 'otp' ? 'text-success' : 'text-ink',
                    )}
                  >
                    Nhận OTP qua email
                  </strong>
                  <span className="text-ink-muted mt-0.5 block text-[11px] leading-4">
                    Nhận mã 6 số gửi tới email đã đăng ký hợp đồng.
                  </span>
                </span>
                {renterMethod === 'otp' ? (
                  <span className="bg-success grid size-5 shrink-0 place-items-center rounded-full text-white">
                    <CheckIcon className="size-3" />
                  </span>
                ) : (
                  <ChevronRightIcon className="text-success size-4 shrink-0" />
                )}
              </button>
            </div>
          ) : null}

          {mode !== 'otp' || renterMethod ? (
            <>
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
                  <InputOTP
                    id="login-otp"
                    maxLength={6}
                    value={code}
                    onChange={(value) => setCode(value.replace(/\D/g, ''))}
                    containerClassName="w-full justify-between"
                  >
                    <InputOTPGroup className="w-full justify-between">
                      {Array.from({ length: 6 }, (_, index) => (
                        <InputOTPSlot key={index} index={index} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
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
            <>
              <Field id="login-password" label="Mật khẩu" required>
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Nhập mật khẩu của bạn"
                />
              </Field>
              <div className="mb-2 flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-brand text-[12.5px] font-semibold underline underline-offset-[3px]"
                >
                  Quên mật khẩu?
                </Link>
              </div>
            </>
          )}

          <Button type="submit" loading={busy} disabled={!canSubmit} className="w-full">
            {busy
              ? 'Đang xử lý…'
              : isOtp
                ? otpSent
                  ? 'Đăng nhập bằng OTP'
                  : 'Gửi mã OTP'
                : 'Đăng nhập'}
          </Button>
            </>
          ) : null}
          </fieldset>

        </form>
      </section>
    </div>
  );
}
