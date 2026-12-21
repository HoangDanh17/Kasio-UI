'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArchiveIcon, CheckCircle2Icon, RotateCcwIcon, SearchIcon } from 'lucide-react';
import { ApiError, api, fieldError, messageOf } from '@/api/client';
import type { CreateLeaseTemplatePayload, LeaseTemplateResponse } from '@/api/types';
import {
  Badge,
  Button,
  CloseIcon,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Loading,
  PageHeader,
  Pager,
  PlusIcon,
  Section,
  SimpleSelect,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormError } from '@/components/FormError';
import { formatDate, normalizeSearch } from '@/lib/format';
import { TEMPLATE_SCOPE, TEMPLATE_STATUS } from '@/lib/status';
import { notify } from '@/lib/toast';

type LeaseTemplatesViewProps = {
  endpoint: string;
  scope: 'System' | 'Tenant';
  title: string;
  description: string;
};

const EMPTY_DRAFT = { code: '', name: '', body: '' };
const PAGE_SIZE = 10;

function slugify(value: string): string {
  return normalizeSearch(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const TEMPLATE_STATUS_OPTIONS = [
  { value: 'all', label: 'Trạng thái' },
  { value: 'Draft', label: 'Nháp', tone: 'neutral' as const },
  { value: 'Published', label: 'Đang áp dụng', tone: 'ok' as const },
  { value: 'Archived', label: 'Ngưng áp dụng', tone: 'off' as const },
];

export function LeaseTemplatesView({ endpoint, scope, title, description }: LeaseTemplatesViewProps) {
  const [templates, setTemplates] = useState<LeaseTemplateResponse[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [codeTouched, setCodeTouched] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    template: LeaseTemplateResponse;
    action: 'publish' | 'archive';
  } | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setError(null);

    try {
      setTemplates(await api<LeaseTemplateResponse[]>(endpoint));
    } catch (loadError) {
      setError(loadError);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const fields = formError instanceof ApiError ? formError.fields : undefined;
  const filtered = useMemo(() => {
    const term = normalizeSearch(search.trim());
    const list = (templates ?? []).filter((template) => {
      if (statusFilter && template.status !== statusFilter) return false;
      if (!term) return true;
      return (
        normalizeSearch(template.name).includes(term) ||
        normalizeSearch(template.code).includes(term) ||
        normalizeSearch(template.body).includes(term)
      );
    });
    return list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [search, statusFilter, templates]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filterCount = [search.trim(), statusFilter].filter(Boolean).length;

  async function createTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);

    const payload: CreateLeaseTemplatePayload = {
      code: draft.code.trim(),
      name: draft.name.trim(),
      body: draft.body.trim(),
    };

    try {
      await api<LeaseTemplateResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify.created('Đã tạo mẫu hợp đồng', { description: payload.name });
      setDraft(EMPTY_DRAFT);
      setCodeTouched(false);
      setShowForm(false);
      await load();
    } catch (submitError) {
      setFormError(submitError);
      notify.error(messageOf(submitError));
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(id: string, action: 'publish' | 'archive') {
    setActionError(null);
    setActionId(id);

    try {
      await api<LeaseTemplateResponse>(`${endpoint}/${id}/${action}`, { method: 'POST' });
      notify.updated(action === 'publish' ? 'Đã áp dụng mẫu' : 'Đã ngưng áp dụng mẫu');
      setConfirmAction(null);
      await load();
    } catch (actionFailure) {
      setActionError(actionFailure);
      notify.error(messageOf(actionFailure));
    } finally {
      setActionId(null);
    }
  }

  function renderAction(template: LeaseTemplateResponse) {
    if (template.status === 'Draft') {
      return (
        <button
          type="button"
          title="Áp dụng mẫu"
          aria-label={`Áp dụng mẫu ${template.name}`}
          disabled={actionId === template.id}
          className="border-success/20 bg-success-soft text-success hover:bg-success/15 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-40"
          onClick={() => void changeStatus(template.id, 'publish')}
        >
          <CheckCircle2Icon className="size-3.5" />
          Áp dụng
        </button>
      );
    }

    if (template.status === 'Published') {
      return (
        <button
          type="button"
          title="Ngưng áp dụng"
          aria-label={`Ngưng áp dụng mẫu ${template.name}`}
          className="border-danger/20 bg-danger-soft text-danger hover:bg-danger/15 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
          onClick={() => setConfirmAction({ template, action: 'archive' })}
        >
          <ArchiveIcon className="size-3.5" />
          Ngưng
        </button>
      );
    }

    return (
      <button
        type="button"
        title="Áp dụng lại mẫu"
        aria-label={`Áp dụng lại mẫu ${template.name}`}
        disabled={actionId === template.id}
        className="border-success/20 bg-success-soft text-success hover:bg-success/15 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-40"
        onClick={() => setConfirmAction({ template, action: 'publish' })}
      >
        <RotateCcwIcon className="size-3.5" />
        Áp dụng lại
      </button>
    );
  }

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button
            variant={showForm ? 'ghost' : 'primary'}
            icon={showForm ? <CloseIcon /> : <PlusIcon />}
            onClick={() => {
              setShowForm((open) => {
                if (!open) {
                  setCodeTouched(false);
                }
                return !open;
              });
              setFormError(null);
            }}
          >
            {showForm ? 'Đóng form' : 'Tạo mẫu'}
          </Button>
        }
      />

      {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}
      {actionError ? <ErrorNote message={messageOf(actionError)} /> : null}

      {showForm ? (
        <Section
          title="Mẫu mới"
          description="Mẫu chỉ dùng được để tạo hợp đồng sau khi được áp dụng. Nội dung đã tạo hợp đồng không bị ảnh hưởng khi sửa mẫu."
        >
          <form className="flex flex-col gap-1" onSubmit={createTemplate} noValidate>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Field
                id="template-code"
                label="Mã mẫu"
                required
                error={fieldError(fields, 'Code')}
                hint="Tự sinh từ tên mẫu. Mã chỉ dùng để phân biệt và tra cứu mẫu, không phải số hợp đồng."
              >
                <Input
                  id="template-code"
                  value={draft.code}
                  onChange={(event) => {
                    setCodeTouched(true);
                    setDraft({ ...draft, code: event.target.value });
                  }}
                  placeholder="hop-dong-thue-phong-tieu-chuan"
                />
              </Field>

              <Field id="template-name" label="Tên mẫu" required error={fieldError(fields, 'Name')}>
                <Input
                  id="template-name"
                  value={draft.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setDraft({
                      ...draft,
                      name,
                      code: codeTouched ? draft.code : slugify(name),
                    });
                  }}
                  placeholder="Hợp đồng thuê phòng tiêu chuẩn"
                />
              </Field>
            </div>

            <Field id="template-body" label="Nội dung điều khoản" required error={fieldError(fields, 'Body')}>
              <Textarea
                id="template-body"
                rows={10}
                value={draft.body}
                onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                placeholder={'Điều 1: …\nĐiều 2: …'}
              />
            </Field>

            <FormError
              error={formError}
              labels={{ Code: 'Mã mẫu', Name: 'Tên mẫu', Body: 'Nội dung điều khoản' }}
            />

            <div className="flex items-center gap-4 pt-1.5">
              <Button type="submit" loading={busy}>
                Tạo mẫu
              </Button>
            </div>
          </form>
        </Section>
      ) : null}

      <Section
        title={scope === 'System' ? 'Mẫu hệ thống' : 'Mẫu của nhà trọ'}
        description={templates ? `${filtered.length}/${templates.length} mẫu phù hợp.` : undefined}
      >
        <div className="border-line bg-surface-alt/55 mb-4 rounded-xl border p-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative block w-full sm:w-[380px]">
              <span className="sr-only">Tìm mẫu hợp đồng</span>
              <SearchIcon className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm theo tên, mã hoặc nội dung mẫu…"
              />
            </label>
            <div className="w-full sm:w-[200px]">
            <SimpleSelect
              value={statusFilter || 'all'}
              onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value)}
              options={TEMPLATE_STATUS_OPTIONS}
              ariaLabel="Lọc trạng thái mẫu"
            />
            </div>
            <button
              type="button"
              disabled={filterCount === 0}
              onClick={() => {
                setSearch('');
                setStatusFilter('');
              }}
              className="text-ink-muted hover:text-ink inline-flex h-10 min-w-[84px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs whitespace-nowrap disabled:opacity-40"
            >
              <RotateCcwIcon className="size-3.5" />
              Xóa lọc
            </button>
          </div>
        </div>

        {!templates && !error ? <Loading /> : null}

        {templates && templates.length === 0 ? (
          <EmptyState
            title="Chưa có mẫu nào"
            body={
              scope === 'System'
                ? 'Tạo mẫu hệ thống đầu tiên để chủ trọ dùng ngay khi lập hợp đồng.'
                : 'Nhà trọ vẫn dùng được mẫu hệ thống. Tạo mẫu riêng nếu cần điều khoản khác.'
            }
          />
        ) : null}

        {templates && templates.length > 0 && filtered.length === 0 ? (
          <EmptyState title="Không có mẫu phù hợp" body="Thử từ khóa khác hoặc xóa bộ lọc." />
        ) : null}

        {templates && filtered.length > 0 ? (
          <>
            <div className="border-line hidden border-t xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Mẫu</TableHead>
                    <TableHead scope="col">Phạm vi</TableHead>
                    <TableHead scope="col">Phiên bản</TableHead>
                    <TableHead scope="col">Trạng thái</TableHead>
                    <TableHead scope="col">Ngày tạo</TableHead>
                    <TableHead scope="col" className="w-px text-right whitespace-nowrap">
                      Hành động
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <span className="block font-semibold">{template.name}</span>
                        <span className="text-ink-muted block font-mono text-[11.5px]">
                          {template.code}
                        </span>
                        <details className="mt-1">
                          <summary className="text-brand cursor-pointer text-[11.5px] font-semibold">
                            Nội dung
                          </summary>
                          <p className="text-ink-muted mt-1 max-w-[60ch] text-xs whitespace-pre-wrap">
                            {template.body}
                          </p>
                        </details>
                      </TableCell>
                      <TableCell className="text-ink-muted text-[13px]">
                        {TEMPLATE_SCOPE[template.scope]}
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">v{template.version}</TableCell>
                      <TableCell>
                        <Badge tone={TEMPLATE_STATUS[template.status].tone}>
                          {TEMPLATE_STATUS[template.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-ink-muted tabular-nums">
                        {formatDate(template.createdAt)}
                      </TableCell>
                      <TableCell className="w-px text-right whitespace-nowrap">
                        {renderAction(template)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <ul className="border-line divide-line divide-y border-t xl:hidden">
              {pageItems.map((template) => (
                <li key={template.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-semibold break-words">{template.name}</span>
                      <span className="text-ink-muted block font-mono text-[11px] break-all">
                        {template.code} · v{template.version}
                      </span>
                      <details className="mt-1">
                        <summary className="text-brand cursor-pointer text-[11.5px] font-semibold">
                          Nội dung
                        </summary>
                        <p className="text-ink-muted mt-1 text-xs whitespace-pre-wrap">
                          {template.body}
                        </p>
                      </details>
                    </div>
                    <div className="shrink-0">{renderAction(template)}</div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone={TEMPLATE_STATUS[template.status].tone}>
                      {TEMPLATE_STATUS[template.status].label}
                    </Badge>
                    <span className="text-ink-muted text-xs">{TEMPLATE_SCOPE[template.scope]}</span>
                    <span className="text-ink-muted text-xs tabular-nums">
                      {formatDate(template.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <Pager
              page={page}
              totalPages={totalPages}
              onChange={setPage}
            />
          </>
        ) : null}
      </Section>

      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.action === 'archive'
                ? 'Ngưng áp dụng mẫu hợp đồng?'
                : 'Áp dụng lại mẫu hợp đồng?'}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.action === 'archive'
                ? `Mẫu "${confirmAction?.template.name}" sẽ không còn dùng để tạo hợp đồng mới. Bạn có thể áp dụng lại sau.`
                : `Mẫu "${confirmAction?.template.name}" sẽ được dùng lại. Mẫu đang áp dụng cùng mã sẽ được thay thế.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setConfirmAction(null)}
              disabled={Boolean(confirmAction && actionId === confirmAction.template.id)}
            >
              Hủy
            </Button>
            <Button
              variant={confirmAction?.action === 'archive' ? 'danger' : 'primary'}
              disabled={Boolean(confirmAction && actionId === confirmAction.template.id)}
              onClick={() => {
                if (!confirmAction) return;
                void changeStatus(confirmAction.template.id, confirmAction.action);
              }}
            >
              {confirmAction?.action === 'archive' ? 'Ngưng áp dụng' : 'Áp dụng lại'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
