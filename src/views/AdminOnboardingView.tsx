'use client';

import { buttonVariants } from '@/components/ui/button';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import type { CreateTenantPayload, CreatedTenantResponse } from '@/api/types';
import { PersonFields, emptyPerson, personToPayload, type PersonDraft } from '@/components/PersonFields';
import { FormError } from '@/components/FormError';
import { VietnamAddressFields } from '@/components/VietnamAddressFields';
import {
  ArrowRightIcon,
  Button,
  Field,
  Input,
  PageHeader,
  PlusIcon,
  Section,
  Textarea,
} from '@/components/ui';
import { formatDateOnly, formatDateTime, isAtLeastAge, splitList } from '@/lib/format';
import { notify } from '@/lib/toast';

export function AdminOnboardingView() {
  const [tenantName, setTenantName] = useState('');
  const [property, setProperty] = useState({
    address: '',
    province: '',
    ward: '',
    amenities: '',
    rules: '',
    notes: '',
  });
  const [owner, setOwner] = useState<PersonDraft>(emptyPerson);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [result, setResult] = useState<CreatedTenantResponse | null>(null);

  const fields = error instanceof ApiError ? error.fields : undefined;
  const hasFieldErrors = Boolean(error && fields && Object.keys(fields).length > 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isAtLeastAge(owner.dob)) {
      setError(new ApiError(400, 'Chủ trọ phải đủ 18 tuổi trở lên.'));
      return;
    }

    setBusy(true);
    setError(null);

    const payload: CreateTenantPayload = {
      tenantName: tenantName.trim(),
      property: {
        name: tenantName.trim(),
        address: property.address.trim(),
        province: property.province.trim(),
        ward: property.ward.trim(),
        amenities: splitList(property.amenities),
        rules: property.rules.trim() || null,
        notes: property.notes.trim() || null,
      },
      owner: personToPayload(owner),
    };

    try {
      const created = await api<CreatedTenantResponse>('/api/platform/tenants', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult(created);
      notify.created('Đã tạo nhà trọ và gửi email tạo mật khẩu', {
        description: `${tenantName.trim()} · ${owner.email.trim()}`,
      });
    } catch (submitError) {
      setError(submitError);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setError(null);
    setTenantName('');
    setProperty({
      address: '',
      province: '',
      ward: '',
      amenities: '',
      rules: '',
      notes: '',
    });
    setOwner(emptyPerson());
  }

  if (result) {
    const propertyAddress = [property.address, property.ward, property.province]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ');
    const amenities = splitList(property.amenities);
    const rules = property.rules.trim();
    const notes = property.notes.trim();
    const ownerName = owner.fullName.trim();
    const ownerEmail = owner.email.trim();
    const ownerPhone = owner.phoneNumber.trim();
    const ownerAddress = owner.address.trim();
    const ownerGender = Number(owner.gender) === 1 ? 'Nữ' : 'Nam';
    const ownerDob = owner.dob ? formatDateOnly(owner.dob) : '—';

    return (
      <>
        <PageHeader
          title="Nhà trọ đã được tạo"
          description={`Tạo lúc ${formatDateTime(result.createdAt)}. Email hướng dẫn tạo mật khẩu đã gửi tới ${ownerEmail}.`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Link className={buttonVariants({ variant: 'outline', className: 'h-10 px-4 text-[13.5px] font-semibold' })} href="/admin/tenants">
                Danh sách nhà trọ
              </Link>
              <Button variant="ghost" onClick={reset} icon={<PlusIcon />}>
                Tạo nhà trọ khác
              </Button>
            </div>
          }
        />

        <Section
          title="Thông tin nhà trọ"
          description="Thông tin cơ sở đã lưu và hiển thị cho khách thuê."
        >
          <dl className="grid gap-3.5 sm:grid-cols-2">
            {[
              { label: 'Nhà trọ', value: tenantName.trim() },
              { label: 'Thời điểm tạo', value: formatDateTime(result.createdAt) },
              { label: 'Địa chỉ', value: propertyAddress, className: 'sm:col-span-2' },
              {
                label: 'Tiện ích',
                value: amenities.length > 0 ? amenities.join(', ') : 'Chưa khai báo',
                className: 'sm:col-span-2',
              },
              {
                label: 'Nội quy',
                value: rules || 'Chưa khai báo',
                className: 'sm:col-span-2',
              },
              {
                label: 'Ghi chú',
                value: notes || 'Chưa khai báo',
                className: 'sm:col-span-2',
              },
            ].map((row) => (
              <div
                key={row.label}
                className={`border-line rounded-lg border px-3.5 py-3 ${row.className ?? ''}`}
              >
                <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                  {row.label}
                </dt>
                <dd className="mt-1 font-medium break-words whitespace-pre-line">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section
          title="Tài khoản chủ trọ"
          description={`Email kèm liên kết để chủ trọ tự tạo mật khẩu đã được gửi tới ${ownerEmail}.`}
        >
          <dl className="grid gap-3.5 sm:grid-cols-2">
            {[
              { label: 'Chủ nhà trọ', value: ownerName },
              { label: 'Email đăng nhập', value: ownerEmail },
              { label: 'Số điện thoại', value: ownerPhone },
              { label: 'Giới tính', value: ownerGender },
              { label: 'Ngày sinh', value: ownerDob },
              { label: 'Địa chỉ liên hệ', value: ownerAddress, className: 'sm:col-span-2' },
            ].map((row) => (
              <div
                key={row.label}
                className={`border-line rounded-lg border px-3.5 py-3 ${row.className ?? ''}`}
              >
                <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                  {row.label}
                </dt>
                <dd className="mt-1 font-medium break-words whitespace-pre-line">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Tạo nhà trọ"
        description="Tạo nhà trọ, cơ sở đầu tiên và tài khoản chủ trọ. Chủ trọ sẽ nhận email để tự tạo mật khẩu."
      />

      <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
        <Section
          title="Nhà trọ & vị trí"
          description="Chỉ cần tên nhà trọ và địa chỉ. Tỉnh/phường được chọn từ danh mục hành chính Việt Nam."
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Field id="tenant-name" label="Tên nhà trọ" required error={fieldError(fields, 'TenantName')}>
              <Input
                id="tenant-name"
                value={tenantName}
                onChange={(event) => setTenantName(event.target.value)}
                placeholder="Nhà trọ Hòa Bình"
              />
            </Field>

            <Field
              id="property-address"
              label="Địa chỉ"
              required
              error={fieldError(fields, 'Property.Address')}
            >
              <Input
                id="property-address"
                value={property.address}
                onChange={(event) => setProperty({ ...property, address: event.target.value })}
                placeholder="12 Lê Lợi"
              />
            </Field>

            <div className="lg:col-span-2">
              <VietnamAddressFields
                province={property.province}
                ward={property.ward}
                provinceError={fieldError(fields, 'Property.Province')}
                wardError={fieldError(fields, 'Property.Ward')}
                onChange={(patch) => setProperty({ ...property, ...patch })}
              />
            </div>

            <Field
              id="property-amenities"
              label="Tiện ích chung"
              hint="Phân tách bằng dấu phẩy: wifi, giữ xe, máy giặt."
              error={fieldError(fields, 'Property.Amenities')}
              className="lg:col-span-2"
            >
              <Input
                id="property-amenities"
                value={property.amenities}
                onChange={(event) => setProperty({ ...property, amenities: event.target.value })}
                placeholder="wifi, giữ xe, máy giặt"
              />
            </Field>

            <Field
              id="property-rules"
              label="Nội quy"
              error={fieldError(fields, 'Property.Rules')}
            >
              <Textarea
                id="property-rules"
                rows={3}
                value={property.rules}
                onChange={(event) => setProperty({ ...property, rules: event.target.value })}
                placeholder="Giờ giấc, khách ở lại, thú nuôi…"
              />
            </Field>

            <Field
              id="property-notes"
              label="Ghi chú"
              error={fieldError(fields, 'Property.Notes')}
            >
              <Textarea
                id="property-notes"
                rows={3}
                value={property.notes}
                onChange={(event) => setProperty({ ...property, notes: event.target.value })}
                placeholder="Ghi chú nội bộ về nhà trọ: giờ mở cổng, liên hệ bảo vệ, lưu ý bàn giao…"
              />
            </Field>
          </div>
        </Section>

        <Section
          title="Tài khoản chủ trọ"
          description="Chủ trọ sẽ nhận email để tự tạo mật khẩu đăng nhập sau khi nhà trọ được tạo."
        >
          <PersonFields
            idPrefix="owner"
            draft={owner}
            errors={fields}
            errorPrefix="Owner"
            onChange={(patch) => setOwner({ ...owner, ...patch })}
          />
        </Section>

        <FormError
          error={error}
          message={hasFieldErrors ? 'Kiểm tra lại thông tin nhà trọ và chủ trọ.' : undefined}
          labels={{
            TenantName: 'Tên nhà trọ',
            'Property.Address': 'Địa chỉ cơ sở',
            'Property.Province': 'Tỉnh/Thành phố',
            'Property.Ward': 'Phường/Xã',
            'Property.Amenities': 'Tiện ích',
            'Property.Rules': 'Nội quy',
            'Property.Notes': 'Ghi chú',
            'Owner.FullName': 'Họ tên chủ trọ',
            'Owner.Email': 'Email chủ trọ',
            'Owner.Password': 'Mật khẩu',
            'Owner.PhoneNumber': 'Số điện thoại',
            'Owner.Address': 'Địa chỉ liên hệ',
            'Owner.Dob': 'Ngày sinh',
            'Owner.Gender': 'Giới tính',
          }}
        />

        <div className="flex flex-col items-start gap-2 pt-1.5 lg:flex-row lg:items-center lg:gap-4">
          <Button
            type="submit"
            loading={busy}
            disabled={!tenantName.trim()}
            icon={<ArrowRightIcon />}
          >
            {busy ? 'Đang tạo…' : 'Tạo nhà trọ'}
          </Button>
          <p className="text-ink-muted text-xs">
            Một transaction: lỗi ở bất kỳ bước nào sẽ không để lại dữ liệu.
          </p>
        </div>
      </form>
    </>
  );
}
