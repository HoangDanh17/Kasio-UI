'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { ApiError, api, fieldError } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { FormError } from '@/components/FormError';
import { PasswordInput } from '@/components/PasswordInput';
import { Button, Field } from '@/components/ui';
import { meetsPasswordPolicy, PASSWORD_HINT } from '@/lib/password';
import { notify } from '@/lib/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function ChangePasswordDialog() {
  const { logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const fields = error instanceof ApiError ? error.fields : undefined;
  const currentError =
    fieldError(fields, 'CurrentPassword') ?? fields?.['User.IncorrectCurrentPassword']?.[0];

  function reset() {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!meetsPasswordPolicy(newPassword)) {
      setError(new ApiError(400, PASSWORD_HINT));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(new ApiError(400, 'Mật khẩu nhập lại không khớp.'));
      return;
    }

    if (newPassword === currentPassword) {
      setError(new ApiError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại.'));
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      notify.created('Đã đổi mật khẩu', {
        description: 'Vui lòng đăng nhập lại bằng mật khẩu mới.',
      });
      await logout();
      router.replace('/login?changed=1');
    } catch (submitError) {
      setError(submitError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="text-rail-muted hover:text-rail-ink flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px] lg:min-h-0"
      >
        <KeyRound className="size-4" />
        Đổi mật khẩu
      </button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Đổi mật khẩu</DialogTitle>
            <DialogDescription>
              Mật khẩu mới cần ít nhất 8 ký tự, gồm chữ in hoa, chữ số và ký tự đặc biệt. Sau khi
              đổi, các phiên đăng nhập khác sẽ bị đăng xuất.
            </DialogDescription>
          </DialogHeader>

          <form className="flex flex-col" onSubmit={submit} noValidate>
            <fieldset disabled={busy} className="contents">
            <Field
              id="password-current"
              label="Mật khẩu hiện tại"
              required
              error={currentError}
            >
              <PasswordInput
                id="password-current"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Nhập mật khẩu đang dùng"
              />
            </Field>

            <Field
              id="password-new"
              label="Mật khẩu mới"
              required
              error={fieldError(fields, 'NewPassword')}
              hint={PASSWORD_HINT}
            >
              <PasswordInput
                id="password-new"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Tối thiểu 8 ký tự"
              />
            </Field>

            <Field id="password-confirm" label="Nhập lại mật khẩu mới" required>
              <PasswordInput
                id="password-confirm"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Nhập lại mật khẩu mới"
              />
            </Field>

            <FormError
              error={error}
              labels={{
                CurrentPassword: 'Mật khẩu hiện tại',
                NewPassword: 'Mật khẩu mới',
                'User.IncorrectCurrentPassword': 'Mật khẩu hiện tại',
              }}
            />

            <div className="mt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
                Hủy
              </Button>
              <Button
                type="submit"
                variant="create"
                loading={busy}
                disabled={
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword ||
                  newPassword !== confirmPassword
                }
              >
                Đổi mật khẩu
              </Button>
            </div>
            </fieldset>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
