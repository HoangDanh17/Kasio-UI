'use client';

import { useEffect, useState } from 'react';
import { Field, SearchableSelect } from '@/components/ui';
import { cn } from '@/lib/utils';

type Province = {
  name: string;
  code: number;
};

type Ward = {
  name: string;
  code: number;
  province_code: number;
};

type ProvinceWithWards = Province & { wards?: Ward[] };

const API_BASE = 'https://provinces.open-api.vn/api/v2';

let provincesRequest: Promise<Province[]> | null = null;
const wardRequests = new Map<number, Promise<Ward[]>>();

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`);

  if (!response.ok) {
    throw new Error(`Không tải được dữ liệu địa chỉ (${response.status}).`);
  }

  return response.json() as Promise<T>;
}

function loadProvinces(): Promise<Province[]> {
  provincesRequest ??= getJson<Province[]>('/p/').catch((error: unknown) => {
    provincesRequest = null;
    throw error;
  });

  return provincesRequest;
}

function loadWards(provinceCode: number): Promise<Ward[]> {
  let request = wardRequests.get(provinceCode);

  if (!request) {
    request = getJson<ProvinceWithWards>(`/p/${provinceCode}?depth=2`)
      .then((province) => province.wards ?? [])
      .catch((error: unknown) => {
        wardRequests.delete(provinceCode);
        throw error;
      });
    wardRequests.set(provinceCode, request);
  }

  return request;
}

export function VietnamAddressFields({
  idPrefix = 'property',
  province,
  ward,
  provinceError,
  wardError,
  required = true,
  className,
  onChange,
}: {
  idPrefix?: string;
  province: string;
  ward: string;
  provinceError?: string;
  wardError?: string;
  required?: boolean;
  className?: string;
  onChange: (patch: { province?: string; ward?: string }) => void;
}) {
  const [provinces, setProvinces] = useState<Province[] | null>(null);
  const [wards, setWards] = useState<Ward[] | null>(null);
  const [provinceCode, setProvinceCode] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [wardsLoading, setWardsLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(null);

    loadProvinces()
      .then((items) => {
        if (active) {
          setProvinces(items);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Không tải được tỉnh/thành.');
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!provinces) {
      return;
    }

    const matched = provinces.find((item) => item.name === province) ?? null;
    setProvinceCode(matched?.code ?? null);
  }, [province, provinces]);

  useEffect(() => {
    if (!provinceCode) {
      setWards(null);
      setWardsLoading(false);
      return;
    }

    let active = true;
    setWardsLoading(true);

    loadWards(provinceCode)
      .then((items) => {
        if (active) {
          setWards(items);
        }
      })
      .catch(() => {
        if (active) {
          setWards(null);
        }
      })
      .finally(() => {
        if (active) {
          setWardsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [provinceCode]);

  function chooseProvince(name: string) {
    onChange({ province: name, ward: '' });
  }

  const provinceOptions = (provinces ?? []).map((item) => ({
    value: item.name,
    label: item.name,
  }));

  const wardOptions = (wards ?? []).map((item) => ({
    value: item.name,
    label: item.name,
  }));

  const provincePlaceholder = loadError
    ? 'Không tải được danh sách tỉnh/thành'
    : provinces
      ? 'Chọn tỉnh / thành phố'
      : 'Đang tải tỉnh / thành phố…';

  const wardPlaceholder = !province
    ? 'Chọn tỉnh / thành phố trước'
    : wardsLoading
      ? 'Đang tải phường / xã…'
      : 'Chọn phường / xã';

  return (
    <div className={cn('grid grid-cols-1 gap-4 lg:grid-cols-2', className)}>
      <Field
        id={`${idPrefix}-province`}
        label="Tỉnh / thành phố"
        required={required}
        error={provinceError}
        hint={
          loadError ? (
            <span className="text-danger">
              {loadError}{' '}
              <button
                type="button"
                className="underline underline-offset-[3px]"
                onClick={() => setReloadKey((value) => value + 1)}
              >
                Thử lại
              </button>
            </span>
          ) : undefined
        }
      >
        <SearchableSelect
          id={`${idPrefix}-province`}
          value={province || null}
          onValueChange={chooseProvince}
          options={provinceOptions}
          placeholder={provincePlaceholder}
          searchPlaceholder="Tìm tỉnh / thành phố…"
          disabled={!provinces || Boolean(loadError)}
          ariaLabel="Tỉnh hoặc thành phố"
        />
      </Field>

      <Field
        id={`${idPrefix}-ward`}
        label="Phường / xã"
        required={required}
        error={wardError}
        hint="Chỉ hiển thị phường/xã thuộc tỉnh đã chọn. Gõ để tìm nhanh."
      >
        <SearchableSelect
          id={`${idPrefix}-ward`}
          value={ward || null}
          onValueChange={(value) => onChange({ ward: value })}
          options={wardOptions}
          placeholder={wardPlaceholder}
          searchPlaceholder="Tìm phường / xã…"
          disabled={!provinceCode || wardsLoading}
          ariaLabel="Phường hoặc xã"
        />
      </Field>
    </div>
  );
}
