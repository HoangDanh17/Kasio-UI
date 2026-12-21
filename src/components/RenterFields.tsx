import type { Gender } from '@/api/types';
import { fieldError, type FieldErrors } from '@/api/client';
import { latestBirthDate } from '@/lib/format';
import { DateInput, Field, Input, SimpleSelect } from './ui';

export type RenterDraft = {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  gender: string;
  dob: string;
};

export function emptyRenter(): RenterDraft {
  return {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    gender: '0',
    dob: '',
  };
}

export function renterToPayload(draft: RenterDraft): {
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterAddress: string;
  renterGender: Gender;
  renterDob: string;
} {
  return {
    renterFullName: draft.fullName.trim(),
    renterEmail: draft.email.trim(),
    renterPhone: draft.phoneNumber.trim(),
    renterAddress: draft.address.trim(),
    renterGender: Number(draft.gender) === 1 ? 1 : 0,
    renterDob: draft.dob ? `${draft.dob}T00:00:00Z` : '',
  };
}

type RenterFieldsProps = {
  idPrefix: string;
  draft: RenterDraft;
  errors?: FieldErrors;
  onChange: (patch: Partial<RenterDraft>) => void;
};

export function RenterFields({ idPrefix, draft, errors, onChange }: RenterFieldsProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const error = (name: string) => fieldError(errors, name);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Field id={id('fullName')} label="Họ và tên người thuê" required error={error('RenterFullName')}>
        <Input
          id={id('fullName')}
          value={draft.fullName}
          onChange={(event) => onChange({ fullName: event.target.value })}
          autoComplete="name"
          placeholder="Nguyễn Văn Bình"
        />
      </Field>

      <Field
        id={id('email')}
        label="Email nhận link xác nhận"
        hint="Link xác nhận hợp đồng được gửi tới email này."
        required
        error={error('RenterEmail')}
      >
        <Input
          id={id('email')}
          type="email"
          value={draft.email}
          onChange={(event) => onChange({ email: event.target.value })}
          autoComplete="email"
          placeholder="nguoi-thue@example.com"
        />
      </Field>

      <Field
        id={id('phoneNumber')}
        label="Số điện thoại"
        hint="10–12 chữ số, có thể bắt đầu bằng +."
        required
        error={error('RenterPhone')}
      >
        <Input
          id={id('phoneNumber')}
          inputMode="tel"
          value={draft.phoneNumber}
          onChange={(event) => onChange({ phoneNumber: event.target.value })}
          autoComplete="tel"
          placeholder="0901234567"
        />
      </Field>

      <Field id={id('address')} label="Địa chỉ liên hệ" required error={error('RenterAddress')}>
        <Input
          id={id('address')}
          value={draft.address}
          onChange={(event) => onChange({ address: event.target.value })}
          autoComplete="street-address"
          placeholder="Quận 1, TP. Hồ Chí Minh"
        />
      </Field>

      <Field
        id={id('dob')}
        label="Ngày sinh"
        hint="Người thuê phải đủ 18 tuổi trở lên."
        required
        error={error('RenterDob')}
      >
        <DateInput
          id={id('dob')}
          value={draft.dob}
          onChange={(event) => onChange({ dob: event.target.value })}
          max={latestBirthDate()}
        />
      </Field>

      <Field id={id('gender')} label="Giới tính" required error={error('RenterGender')}>
        <SimpleSelect
          id={id('gender')}
          value={draft.gender}
          onValueChange={(gender) => onChange({ gender })}
          options={[
            { value: '0', label: 'Nam' },
            { value: '1', label: 'Nữ' },
          ]}
        />
      </Field>
    </div>
  );
}
