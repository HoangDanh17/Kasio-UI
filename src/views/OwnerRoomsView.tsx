'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, messageOf } from '@/api/client';
import type { PropertyResponse } from '@/api/types';
import {
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  Section,
  SimpleSelect,
} from '@/components/ui';
import { OwnerPropertyRoomsView } from '@/views/OwnerPropertyRoomsView';

export function OwnerRoomsView() {
  const [properties, setProperties] = useState<PropertyResponse[] | null>(null);
  const [propertyId, setPropertyId] = useState('');
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);

    try {
      const list = await api<PropertyResponse[]>('/api/properties');
      setProperties(list);
      setPropertyId((current) => current || list[0]?.id || '');
    } catch (loadError) {
      setError(loadError);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <>
        <PageHeader title="Phòng" />
        <ErrorNote message={messageOf(error)} onRetry={() => void load()} />
      </>
    );
  }

  if (!properties) {
    return <Loading label="Đang tải phòng…" />;
  }

  if (properties.length === 0) {
    return (
      <>
        <PageHeader title="Phòng" description="Quản lý phòng và vật dụng trong nhà trọ." />
        <Section title="Danh sách phòng">
          <EmptyState
            title="Chưa có cơ sở"
            body="Nhà trọ chưa có cơ sở nào. Liên hệ Kasio để được bổ sung."
          />
        </Section>
      </>
    );
  }

  if (properties.length === 1) {
    return <OwnerPropertyRoomsView propertyId={properties[0].id} />;
  }

  return (
    <>
      <PageHeader
        title="Phòng"
        description="Chọn cơ sở để quản lý phòng và vật dụng."
        actions={
          <SimpleSelect
            className="w-64"
            value={propertyId || null}
            onValueChange={setPropertyId}
            ariaLabel="Chọn cơ sở"
            options={properties.map((property) => ({
              value: property.id,
              label: property.name,
            }))}
          />
        }
      />
      {propertyId ? <OwnerPropertyRoomsView propertyId={propertyId} /> : null}
    </>
  );
}
