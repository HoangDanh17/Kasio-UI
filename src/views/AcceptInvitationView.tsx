'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, api, messageOf } from '@/api/client';
import { FormError } from '@/components/FormError';
import { PasswordInput } from '@/components/PasswordInput';
import {
  Button,
  DateInput,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  PageHeader,
  Section,
  SimpleSelect,
} from '@/components/ui';
import type {
  AcceptStaffInvitationPayload,
  Gender,
  StaffInvitationInfo,
} from '@/api/types';
import { formatDateTime } from '@/lib/format';
import { meetsPasswordPolicy, PASSWORD_HINT } from '@/lib/password';

export function AcceptInvitationView() {
  const [token, setToken] = useState('');
  const [info, setInfo] = useState<StaffInvitationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState<Gender>(0);
  const [dob, setDob] = useState('');
  const [formError, setFormError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const load = useCallback(async () => {
    const current = new URLSearchParams(window.location.search).get('token') ?? '';
    setToken(current);
    setLoading(true);
    setError(null);

    if (!current) {
      setError(new Error('Thiếu token trong liên kết mời.'));
      setLoading(false);
      return;
    }

    try {
      setInfo(
        await api<StaffInvitationInfo>(
          `/api/staff/invitations/${encodeURIComponent(current)}`,
          {},
          { auth: false },
        ),
      );
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!meetsPasswordPolicy(password)) {
      setFormError(new ApiError(400, PASSWORD_HINT));
      return;
    }

    setBusy(true);
    setFormError(null);

    const payload: AcceptStaffInvitationPayload = {
      token,
      password,
      address: address.trim(),
      gender,
      dob,
    };

    try {
      await api('/api/staff/invitations/accept', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, { auth: false });
      setAccepted(true);
    } catch (acceptError) {
      setFormError(acceptError);
    } finally {
      setBusy(false);
    }
  }

  const fields = formError instanceof ApiError ? formError.fields : undefined;

  return (
    <div className="bg-bg min-h-dvh">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title="Chấp nhận lời mời nhân sự"
        description="Tạo mật khẩu để kích hoạt tài khoản làm việc tại cơ sở được mời."
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {loading ? <Loading label="Đang kiểm tra lời mời…" /> : null}

      {accepted ? (
        <Section title="Kích hoạt thành công">
          <p className="text-ink-soft text-[13.5px]">
            Tài khoản nhân sự đã được tạo. Đăng nhập bằng email được mời.
          </p>
          <Link className="text-brand mt-2 inline-block text-sm font-semibold" href="/login">
            Đi tới đăng nhập
          </Link>
        </Section>
      ) : null}

      {!loading && !accepted && !info ? (
        <Section title="Lời mời không hợp lệ">
          <EmptyState
            title="Không tìm thấy lời mời"
            body="Liên kết có thể đã hết hạn hoặc đã được sử dụng. Liên hệ chủ trọ để được mời lại."
          />
        </Section>
      ) : null}

      {!loading && !accepted && info ? (
        <Section
          title={`Xin chào ${info.fullName}`}
          description={`Email: ${info.email} · Điện thoại: ${info.phoneNumber} · Hết hạn ${formatDateTime(info.expiresAt)}`}
        >
          <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field
                id="accept-password"
                label="Mật khẩu"
                required
                hint={PASSWORD_HINT}
                error={fields?.Password?.[0]}
              >
                <PasswordInput
                  id="accept-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ví dụ: Kasio@2026"
                />
              </Field>
              <Field id="accept-dob" label="Ngày sinh" required error={fields?.Dob?.[0]}>
                <DateInput
                  id="accept-dob"
                  value={dob}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => setDob(event.target.value)}
                />
              </Field>
              <Field id="accept-gender" label="Giới tính" required>
                <SimpleSelect
                  id="accept-gender"
                  value={String(gender)}
                  onValueChange={(value) => setGender(Number(value) as Gender)}
                  options={[
                    { value: '0', label: 'Nam' },
                    { value: '1', label: 'Nữ' },
                  ]}
                />
              </Field>
              <Field id="accept-address" label="Địa chỉ" required error={fields?.Address?.[0]}>
                <Input
                  id="accept-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Địa chỉ hiện tại"
                />
              </Field>
            </div>

            <FormError
              error={formError}
              labels={{
                Password: 'Mật khẩu',
                Dob: 'Ngày sinh',
                Address: 'Địa chỉ',
                Gender: 'Giới tính',
              }}
            />

            <div className="pt-1.5">
              <Button type="submit" loading={busy} disabled={!password || !address.trim() || !dob}>
                {busy ? 'Đang kích hoạt…' : 'Chấp nhận lời mời'}
              </Button>
            </div>
          </form>
        </Section>
      ) : null}
      </div>
    </div>
  );
}
