import type { Gender } from '@/api/types';
import { fieldError, type FieldErrors } from '@/api/client';
import { latestBirthDate } from '@/lib/format';
import { DateInput, Field, Input, SimpleSelect } from './ui';
import { VietnamAddressFields } from './VietnamAddressFields';

export type RenterDraft = {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  province: string;
  ward: string;
  idNumber: string;
  gender: string;
  dob: string;
};

export function emptyRenter(): RenterDraft {
  return {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    province: '',
    ward: '',
    idNumber: '',
    gender: '0',
    dob: '',
  };
}

export function renterToPayload(draft: RenterDraft): {
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterAddress: string;
  renterWard: string;
  renterProvince: string;
  renterIdNumber: string;
  renterGender: Gender;
  renterDob: string;
} {
  return {
    renterFullName: draft.fullName.trim(),
    renterEmail: draft.email.trim(),
    renterPhone: draft.phoneNumber.trim(),
    renterAddress: draft.address.trim(),
    renterWard: draft.ward.trim(),
    renterProvince: draft.province.trim(),
    renterIdNumber: draft.idNumber.trim(),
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

      <Field
        id={id('idNumber')}
        label="Số CCCD"
        hint="Gồm 9 đến 12 chữ số."
        required
        error={error('RenterIdNumber')}
      >
        <Input
          id={id('idNumber')}
          inputMode="numeric"
          maxLength={12}
          value={draft.idNumber}
          onChange={(event) =>
            onChange({ idNumber: event.target.value.replace(/\D/g, '').slice(0, 12) })
          }
          placeholder="079123456789"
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

      <Field
        id={id('address')}
        label="Địa chỉ (số nhà, đường)"
        required
        error={error('RenterAddress')}
        className="lg:col-span-2"
      >
        <Input
          id={id('address')}
          value={draft.address}
          onChange={(event) => onChange({ address: event.target.value })}
          autoComplete="street-address"
          placeholder="12 Lê Lợi"
        />
      </Field>

      <div className="lg:col-span-2">
        <VietnamAddressFields
          idPrefix={`${idPrefix}-address`}
          province={draft.province}
          ward={draft.ward}
          provinceError={error('RenterProvince')}
          wardError={error('RenterWard')}
          onChange={(patch) => onChange(patch)}
        />
      </div>
    </div>
  );
}
