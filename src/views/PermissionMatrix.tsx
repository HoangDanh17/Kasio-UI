'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDownIcon, ChevronRightIcon, SearchIcon } from 'lucide-react';
import { api, messageOf } from '@/api/client';
import { normalizeSearch } from '@/lib/format';
import { notify } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { PermissionState, RolePermission } from '@/api/types';
import {
  Badge,
  Button,
  EmptyState,
  ErrorNote,
  Input,
  Loading,
  SimpleSelect,
} from '@/components/ui';

type Effect = 'Inherit' | 'Allow' | 'Deny';

const EFFECT_OPTIONS = [
  { value: 'Inherit', label: 'Mặc định', tone: 'off' as const },
  { value: 'Allow', label: 'Cho phép', tone: 'ok' as const },
  { value: 'Deny', label: 'Từ chối', tone: 'danger' as const },
];

const GROUP_LABELS: Record<string, string> = {
  'Người dùng': 'Người dùng',
  'Vai trò': 'Vai trò',
  'Quyền': 'Quyền',
  Tenant: 'Nhà trọ',
  Property: 'Cơ sở',
  Room: 'Phòng',
  'Tài chính': 'Tài chính',
  'Tin đăng': 'Tin đăng',
  'Hợp đồng': 'Hợp đồng',
  'Tài liệu': 'Tài liệu',
  'Biên bản': 'Biên bản',
  'Điện nước': 'Điện nước',
  'Hóa đơn': 'Hóa đơn',
  Ticket: 'Hỗ trợ',
  'Thông báo': 'Thông báo',
  Audit: 'Nhật ký',
  Platform: 'Nền tảng',
};

function groupLabel(group: string): string {
  return GROUP_LABELS[group] ?? group;
}

function isEffect(value: string): value is Effect {
  return value === 'Inherit' || value === 'Allow' || value === 'Deny';
}

export function PermissionMatrix({
  endpoint,
  canEdit,
  hidePlatform,
  restrictOwnerReserved,
}: {
  endpoint: string;
  canEdit: boolean;
  hidePlatform?: boolean;
  restrictOwnerReserved?: boolean;
}) {
  const [states, setStates] = useState<PermissionState[] | null>(null);
  const [catalog, setCatalog] = useState<RolePermission[]>([]);
  const [draft, setDraft] = useState<Record<string, Effect>>({});
  const [error, setError] = useState<unknown>(null);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setError(null);
    setStates(null);

    try {
      const [nextStates, catalogue] = await Promise.all([
        api<PermissionState[]>(endpoint),
        api<RolePermission[]>('/api/permissions'),
      ]);

      setStates(nextStates);
      setCatalog(catalogue);
      setDraft(
        Object.fromEntries(
          nextStates.map((state) => [state.id, isEffect(state.setting) ? state.setting : 'Inherit']),
        ),
      );
      setSavedAt(null);
    } catch (loadError) {
      setError(loadError);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  const groupByName = useMemo(
    () => new Map(catalog.map((permission) => [permission.name, permission])),
    [catalog],
  );

  const rows = useMemo(() => {
    if (!states) return [];

    return states
      .filter((state) => !hidePlatform || !state.name.startsWith('platform.'))
      .sort((a, b) => {
        const groupA = groupByName.get(a.name)?.group ?? '';
        const groupB = groupByName.get(b.name)?.group ?? '';
        return groupA.localeCompare(groupB) || a.displayName.localeCompare(b.displayName);
      });
  }, [states, groupByName, hidePlatform]);

  const changes = useMemo(() => {
    if (!states) return [];

    return states
      .filter((state) => draft[state.id] !== state.setting)
      .map((state) => ({ permissionId: state.id, effect: draft[state.id] }));
  }, [states, draft]);

  const grouped = useMemo(() => {
    const term = normalizeSearch(search.trim());
    const filtered = rows.filter((state) => {
      if (!term) return true;
      return (
        normalizeSearch(state.displayName).includes(term) ||
        normalizeSearch(state.name).includes(term) ||
        normalizeSearch(groupLabel(groupByName.get(state.name)?.group ?? '')).includes(term)
      );
    });

    return filtered.reduce<Record<string, PermissionState[]>>((groups, state) => {
      const group = groupByName.get(state.name)?.group ?? 'Khác';
      groups[group] = [...(groups[group] ?? []), state];
      return groups;
    }, {});
  }, [draft, groupByName, rows, search]);

  useEffect(() => {
    if (!states) return;

    const initial: Record<string, boolean> = {};
    for (const state of states) {
      const group = groupByName.get(state.name)?.group ?? 'Khác';
      const effect = draft[state.id] ?? state.setting;
      const enabled = effect === 'Allow' ? true : effect === 'Deny' ? false : state.hasPermission;
      if (enabled) {
        initial[group] = true;
      }
    }
    setOpenGroups(initial);
    // Chỉ chạy một lần sau khi dữ liệu về.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states, catalog]);

  const isRestricted = (state: PermissionState): boolean =>
    Boolean(restrictOwnerReserved && groupByName.get(state.name)?.ownerReserved);

  const effective = (state: PermissionState): boolean => {
    const effect = draft[state.id] ?? state.setting;
    return effect === 'Allow' ? true : effect === 'Deny' ? false : state.hasPermission;
  };

  function setEffect(stateId: string, effect: string) {
    if (!isEffect(effect)) return;

    setDraft((current) => ({ ...current, [stateId]: effect }));
    setSavedAt(null);
  }

  function resetDraft() {
    if (!states) return;

    setDraft(
      Object.fromEntries(
        states.map((state) => [state.id, isEffect(state.setting) ? state.setting : 'Inherit']),
      ),
    );
  }

  async function save() {
    if (changes.length === 0) return;

    setSaving(true);
    setSaveError(null);

    try {
      await api(endpoint, {
        method: 'PUT',
        body: JSON.stringify({ changes }),
      });
      notify.updated('Đã lưu phân quyền');
      await load();
      setSavedAt(Date.now());
    } catch (saveFailure) {
      setSaveError(saveFailure);
      notify.error(messageOf(saveFailure));
    } finally {
      setSaving(false);
    }
  }

  const groupNames = Object.keys(grouped).sort((a, b) =>
    groupLabel(a).localeCompare(groupLabel(b), 'vi'),
  );
  const anySearching = search.trim().length > 0;

  return (
    <div>
      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {saveError ? <ErrorNote message={messageOf(saveError)} /> : null}
      {savedAt ? <p className="text-success mb-4 text-[13px] font-medium">Đã lưu thay đổi.</p> : null}

      {!states && !error ? <Loading label="Đang tải quyền…" /> : null}

      {states && states.length === 0 ? (
        <EmptyState title="Không có quyền nào" body="Catalog quyền đang trống." />
      ) : null}

      {states && states.length > 0 ? (
        <>
          <div className="mb-4 w-full sm:w-80">
            <label className="relative block">
              <span className="sr-only">Tìm quyền</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm quyền…"
              />
            </label>
          </div>

          <div className="max-h-[62dvh] space-y-2 overflow-y-auto pr-1">
            {groupNames.length === 0 ? (
              <EmptyState title="Không có quyền phù hợp" body="Thử từ khóa khác để tìm quyền cần cấp." />
            ) : null}

            {groupNames.map((group) => {
              const groupRows = grouped[group];
              const open = anySearching || openGroups[group] || false;
              const overrides = groupRows.filter(
                (state) => (draft[state.id] ?? state.setting) !== 'Inherit',
              ).length;
              const granted = groupRows.filter((state) => effective(state)).length;

              return (
                <section key={group} className="border-line bg-surface overflow-hidden rounded-xl border">
                  <button
                    type="button"
                    className="hover:bg-surface-alt/60 flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-3.5 py-3 text-left"
                    onClick={() =>
                      setOpenGroups((current) => ({ ...current, [group]: !current[group] }))
                    }
                    aria-expanded={open}
                  >
                    {open ? (
                      <ChevronDownIcon className="text-ink-muted size-4 shrink-0" />
                    ) : (
                      <ChevronRightIcon className="text-ink-muted size-4 shrink-0" />
                    )}
                    <span className="font-semibold">{groupLabel(group)}</span>
                    <span className="text-ink-muted text-xs">{groupRows.length} quyền</span>
                    <span className="ml-auto flex items-center gap-2">
                      <Badge tone="ok">{granted} hiệu lực</Badge>
                      {overrides > 0 ? <Badge tone="warn">{overrides} ghi đè</Badge> : null}
                    </span>
                  </button>

                  {open ? (
                    <div className="divide-line border-line divide-y border-t">
                      {groupRows.map((state) => {
                        const effect = draft[state.id] ?? state.setting;
                        const restricted = isRestricted(state);

                        return (
                          <div
                            key={state.id}
                            title={state.name}
                            className={cn(
                              'border-line flex flex-col gap-2 border-b px-3.5 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4',
                              effect === 'Allow' && 'bg-success-soft/35',
                              effect === 'Deny' && 'bg-danger-soft/35',
                              effect === 'Inherit' && 'hover:bg-surface-alt/50',
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={cn(
                                    'size-2 shrink-0 rounded-full',
                                    effective(state) ? 'bg-success' : 'bg-line-strong',
                                  )}
                                  aria-hidden="true"
                                />
                                <span className="text-ink-soft font-medium">{state.displayName}</span>
                                {restricted ? <Badge tone="warn">Chỉ chủ trọ được cấp</Badge> : null}
                                {effect !== 'Inherit' ? (
                                  <Badge tone={effect === 'Allow' ? 'ok' : 'danger'}>
                                    {effect === 'Allow' ? 'Ghi đè: cho phép' : 'Ghi đè: từ chối'}
                                  </Badge>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {restricted ? (
                                <span className="text-ink-muted text-xs">Không chỉnh được</span>
                              ) : (
                                <SimpleSelect
                                  className="w-36"
                                  value={effect}
                                  onValueChange={(value) => setEffect(state.id, value)}
                                  ariaLabel={`Thiết lập ${state.name}`}
                                  disabled={!canEdit}
                                  options={EFFECT_OPTIONS}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>

          {canEdit && changes.length > 0 ? (
            <div className="border-line bg-surface sticky bottom-0 mt-3 flex flex-wrap items-center gap-3 rounded-xl border px-3.5 py-3 shadow-[0_-4px_18px_rgba(19,25,22,0.06)]">
              <Button onClick={() => void save()} disabled={saving}>
                {saving ? 'Đang lưu…' : `Lưu thay đổi (${changes.length})`}
              </Button>
              <Button variant="ghost" onClick={resetDraft} disabled={saving}>
                Bỏ thay đổi
              </Button>
              <span className="text-ink-muted text-xs">{changes.length} quyền chưa lưu.</span>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
