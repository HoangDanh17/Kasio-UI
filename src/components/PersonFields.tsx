import type { AssignOwnerPayload } from '../api/types';
import { fieldError, type FieldErrors } from '../api/client';
import { DateInput, Field, Input, SimpleSelect } from './ui';

export type PersonDraft = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
  gender: string;
  dob: string;
};

export function emptyPerson(): PersonDraft {
  return {
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    address: '',
    gender: '0',
    dob: '',
  };
}

export function personToPayload(draft: PersonDraft): AssignOwnerPayload {
  return {
    fullName: draft.fullName.trim(),
    email: draft.email.trim(),
    password: draft.password,
    phoneNumber: draft.phoneNumber.trim(),
    address: draft.address.trim(),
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

export function PersonFields({ idPrefix, draft, errors, errorPrefix, onChange }: PersonFieldsProps) {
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
        id={id('password')}
        label="Mật khẩu ban đầu"
        hint="Tối thiểu 6 ký tự. Chủ trọ nên đổi sau lần đăng nhập đầu."
        required
        error={error('Password')}
      >
        <Input
          id={id('password')}
          type="password"
          value={draft.password}
          onChange={(event) => onChange({ password: event.target.value })}
          autoComplete="new-password"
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
        id={id('address')}
        label="Địa chỉ liên hệ"
        required
        error={error('Address')}
        className="lg:col-span-2"
      >
        <Input
          id={id('address')}
          value={draft.address}
          onChange={(event) => onChange({ address: event.target.value })}
          autoComplete="street-address"
          placeholder="Quận 1, TP. Hồ Chí Minh"
        />
      </Field>

      <Field id={id('dob')} label="Ngày sinh" required error={error('Dob')}>
        <DateInput
          id={id('dob')}
          value={draft.dob}
          onChange={(event) => onChange({ dob: event.target.value })}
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
