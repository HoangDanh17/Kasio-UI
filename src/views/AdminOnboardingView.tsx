'use client';

import { buttonVariants } from '@/components/ui/button';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import type { CreateTenantPayload, CreatedTenantResponse } from '@/api/types';
import { PersonFields, emptyPerson, personToPayload, type PersonDraft } from '@/components/PersonFields';
import { VietnamAddressFields } from '@/components/VietnamAddressFields';
import {
  ArrowRightIcon,
  Button,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  PlusIcon,
  Section,
  Textarea,
} from '@/components/ui';
import { formatDateTime, splitList } from '@/lib/format';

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
    return (
      <>
        <PageHeader
          title="Nhà trọ đã được tạo"
          description={`Tạo lúc ${formatDateTime(result.createdAt)}. Chủ trọ có thể đăng nhập ngay bằng email và mật khẩu đã nhập.`}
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

        <Section title="Thông tin nhà trọ" description="Chủ trọ đăng nhập bằng email bên dưới.">
          <dl className="grid gap-3.5">
            {[
              { label: 'Nhà trọ', value: tenantName },
              {
                label: 'Địa chỉ',
                value: `${property.address}, ${property.ward}, ${property.province}`,
              },
              { label: 'Chủ nhà trọ', value: `${owner.fullName} · ${owner.email}` },
              { label: 'Thời điểm tạo', value: formatDateTime(result.createdAt) },
            ].map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-1 gap-1 lg:grid-cols-[160px_minmax(0,1fr)] lg:items-baseline"
              >
                <dt className="text-ink-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                  {row.label}
                </dt>
                <dd className="break-words">{row.value}</dd>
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
        description="Tạo nhà trọ, cơ sở đầu tiên và tài khoản chủ trọ trong một lần gửi. Không có bước thứ hai."
      />

      <form className="flex flex-col gap-1" onSubmit={submit} noValidate>
        {error ? (
          <ErrorNote
            message={
              hasFieldErrors
                ? 'Một số trường chưa hợp lệ. Kiểm tra các ô được đánh dấu.'
                : messageOf(error)
            }
          />
        ) : null}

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
          description="Chủ trọ dùng email này để đăng nhập. Mật khẩu nên được đổi sau lần đầu."
        >
          <PersonFields
            idPrefix="owner"
            draft={owner}
            errors={fields}
            errorPrefix="Owner"
            onChange={(patch) => setOwner({ ...owner, ...patch })}
          />
        </Section>

        <div className="flex flex-col items-start gap-2 pt-1.5 lg:flex-row lg:items-center lg:gap-4">
          <Button type="submit" disabled={busy} icon={<ArrowRightIcon />}>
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
