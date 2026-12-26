import type { AssignOwnerPayload } from '../api/types';
import { fieldError, type FieldErrors } from '../api/client';
import { latestBirthDate } from '@/lib/format';
import { DateInput, Field, Input, SimpleSelect } from './ui';
import { VietnamAddressFields } from './VietnamAddressFields';

export type PersonDraft = {
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  ward: string;
  province: string;
  idNumber: string;
  gender: string;
  dob: string;
};

export function emptyPerson(): PersonDraft {
  return {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    ward: '',
    province: '',
    idNumber: '',
    gender: '0',
    dob: '',
  };
}

export function personToPayload(draft: PersonDraft): AssignOwnerPayload {
  const address = [draft.address, draft.ward, draft.province]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

  return {
    fullName: draft.fullName.trim(),
    email: draft.email.trim(),
    phoneNumber: draft.phoneNumber.trim(),
    address,
    idNumber: draft.idNumber.trim(),
    gender: Number(draft.gender) === 1 ? 1 : 0,
    dob: `${draft.dob}T00:00:00Z`,
  };
}

type PersonFieldsProps = {
  idPrefix: string;
  draft: PersonDraft;
  errors?: FieldErrors;
  errorPrefix?: string;
  onChange: (patch: Partial<PersonDraft>) => void;
};

export function PersonFields({
  idPrefix,
  draft,
  errors,
  errorPrefix,
  onChange,
}: PersonFieldsProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  const error = (name: string) => fieldError(errors, errorPrefix ? `${errorPrefix}.${name}` : name);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Field id={id('fullName')} label="Họ và tên" required error={error('FullName')}>
        <Input
          id={id('fullName')}
          value={draft.fullName}
          onChange={(event) => onChange({ fullName: event.target.value })}
          autoComplete="name"
          placeholder="Nguyễn Văn Bình"
        />
      </Field>

      <Field id={id('email')} label="Email đăng nhập" required error={error('Email')}>
        <Input
          id={id('email')}
          type="email"
          value={draft.email}
          onChange={(event) => onChange({ email: event.target.value })}
          autoComplete="email"
          placeholder="chu@nhatro.vn"
        />
      </Field>

      <Field
        id={id('phoneNumber')}
        label="Số điện thoại"
        hint="10–12 chữ số, có thể bắt đầu bằng +."
        required
        error={error('PhoneNumber')}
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
        error={error('IdNumber')}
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
        id={id('address')}
        label="Địa chỉ liên hệ (số nhà, đường)"
        required
        error={error('Address')}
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
          idPrefix={id('address')}
          province={draft.province}
          ward={draft.ward}
          provinceError={error('Province')}
          wardError={error('Ward')}
          onChange={(patch) => onChange(patch)}
        />
      </div>

      <Field
        id={id('dob')}
        label="Ngày sinh"
        hint="Phải đủ 18 tuổi trở lên."
        required
        error={error('Dob')}
      >
        <DateInput
          id={id('dob')}
          value={draft.dob}
          onChange={(event) => onChange({ dob: event.target.value })}
          max={latestBirthDate()}
        />
      </Field>

      <Field id={id('gender')} label="Giới tính" required error={error('Gender')}>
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
