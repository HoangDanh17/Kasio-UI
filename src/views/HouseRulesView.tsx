'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, messageOf } from '@/api/client';
import {
  Button,
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  Section,
  Textarea,
} from '@/components/ui';
import { notify } from '@/lib/toast';

type HouseRulesResponse = {
  content: string;
  tenantName: string;
  canEdit: boolean;
};

export function HouseRulesView() {
  const [content, setContent] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedContent, setSavedContent] = useState('');
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await api<HouseRulesResponse>('/api/house-rules');
      setContent(result.content);
      setSavedContent(result.content);
      setTenantName(result.tenantName);
      setCanEdit(result.canEdit);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setSaving(true);
    setError(null);

    try {
      const result = await api<HouseRulesResponse>('/api/house-rules', {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
      setContent(result.content);
      setSavedContent(result.content);
      notify.updated('Đã lưu nội quy nhà trọ');
    } catch (saveError) {
      setError(saveError);
      notify.error(messageOf(saveError));
    } finally {
      setSaving(false);
    }
  }

  const dirty = content !== savedContent;

  return (
    <>
      <PageHeader
        title="Nội quy nhà trọ"
        description={
          tenantName
            ? `Quy định chung áp dụng cho phòng thuộc ${tenantName}.`
            : 'Quy định chung áp dụng cho các phòng thuộc nhà trọ.'
        }
        actions={
          canEdit ? (
            <Button loading={saving} disabled={!dirty} onClick={() => void save()}>
              {saving ? 'Đang lưu…' : 'Lưu nội quy'}
            </Button>
          ) : null
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

      <Section title={canEdit ? 'Chỉnh sửa nội quy' : 'Nội quy áp dụng'}>
        {loading ? <Loading label="Đang tải nội quy…" /> : null}

        {!loading && canEdit ? (
          <div className="flex flex-col gap-3">
            <p className="text-ink-muted text-[13px]">
              Nhập nội quy bằng văn bản thường. Mỗi dòng là một điều khoản; nội dung xuống dòng sẽ
              được giữ nguyên khi người thuê xem.
            </p>
            <fieldset disabled={saving} className="contents">
              <Textarea
                rows={18}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={'Ví dụ:\n1. Giữ yên tĩnh sau 22:00.\n2. Không nuôi động vật trong phòng.\n3. Không nấu ăn trong khu vực phòng ngủ.'}
                aria-label="Nội quy nhà trọ"
              />
            </fieldset>
            <div className="text-ink-muted flex items-center justify-between text-xs">
              <span>Không bắt buộc mọi nhà trọ đều có nội quy, nhưng nên cập nhật để người thuê biết.</span>
              <span className="tabular-nums">{content.length}/8000</span>
            </div>
          </div>
        ) : null}

        {!loading && !canEdit ? (
          content.trim().length > 0 ? (
            <div className="border-line rounded-xl border px-4 py-4">
              <p className="text-ink text-[14px] leading-[1.8] whitespace-pre-line">{content}</p>
            </div>
          ) : (
            <EmptyState
              title="Chủ trọ chưa cập nhật nội quy"
              body="Khi chủ trọ cập nhật nội quy nhà trọ, nội dung sẽ hiển thị tại đây."
            />
          )
        ) : null}
      </Section>
    </>
  );
}
