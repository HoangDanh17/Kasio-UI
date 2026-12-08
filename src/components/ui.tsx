'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, Search } from 'lucide-react';
import { vi } from 'react-day-picker/locale';
import { cn } from '@/lib/utils';
import { formatDateOnly, normalizeSearch, toDateInput } from '@/lib/format';
import { Button as ShadcnButton } from '@/components/ui/button';
import { Badge as ShadcnBadge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { Input as ShadcnInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

type ButtonProps = Omit<React.ComponentProps<typeof ShadcnButton>, 'variant'> & {
  variant?: 'primary' | 'ghost' | 'danger';
  icon?: ReactNode;
};

export function Button({ variant = 'primary', icon, className, children, ...rest }: ButtonProps) {
  const shadcnVariant = variant === 'primary' ? 'default' : variant === 'ghost' ? 'outline' : 'destructive';

  return (
    <ShadcnButton
      variant={shadcnVariant}
      className={cn(
        'h-9 gap-2 px-3.5 text-[13px] font-semibold',
        variant === 'primary' && 'shadow-sm',
        variant === 'ghost' && 'border-line-strong bg-surface text-ink hover:bg-surface-alt',
        variant === 'danger' && 'bg-danger text-white hover:bg-[#8a2a24]',
        className,
      )}
      {...rest}
    >
      {icon ? <span className="inline-flex">{icon}</span> : null}
      {children}
    </ShadcnButton>
  );
}

export function Input({ className, ...props }: React.ComponentProps<typeof ShadcnInput>) {
  return <ShadcnInput className={cn('h-10 px-3 text-sm', className)} {...props} />;
}

const viNumberFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** Ô nhập tiền: hiển thị 3.500.000 nhưng giá trị truyền ra vẫn là chuỗi chữ số. */
export function MoneyInput({
  value,
  onChange,
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  value: string;
  onChange: (value: string) => void;
}) {
  const display = value === '' ? '' : viNumberFormatter.format(Number(value) || 0);

  return (
    <Input
      type="text"
      inputMode="numeric"
      value={display}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
      className={className}
      {...props}
    />
  );
}

export function Textarea({
  className,
  rows = 5,
  ...props
}: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(
        'border-line-strong bg-surface w-full resize-y rounded-lg border px-3 py-2 text-sm outline-none transition-colors placeholder:text-(--color-faint) focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Pager({
  page,
  totalPages,
  onChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  return (
    <Pagination
      page={page}
      totalPages={totalPages}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

export type SelectTone = 'neutral' | 'ok' | 'warn' | 'off' | 'info' | 'danger';
export type SelectOption = { value: string; label: string; tone?: SelectTone; description?: string };

const TONE_DOT: Record<SelectTone, string> = {
  neutral: 'bg-line-strong',
  ok: 'bg-success',
  warn: 'bg-warn',
  off: 'bg-faint',
  info: 'bg-info',
  danger: 'bg-danger',
};

function ToneDot({ tone }: { tone?: SelectTone }) {
  if (!tone) return null;

  return (
    <span
      className={cn('size-2 shrink-0 rounded-full', TONE_DOT[tone])}
      aria-hidden="true"
    />
  );
}

export function SimpleSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder,
  className,
  ariaLabel,
  disabled,
  align = 'start',
}: {
  id?: string;
  value: string | null;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  align?: 'start' | 'center' | 'end';
}) {
  const selected = value ? options.find((option) => option.value === value) : undefined;

  return (
    <div className={cn('relative', className)}>
      <Select
        value={value || null}
        onValueChange={(next) => {
          if (next != null) {
            onValueChange(next);
          }
        }}
        items={options}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          aria-label={ariaLabel}
          className="border-line-strong bg-surface text-ink hover:border-ink-muted focus-visible:border-brand focus-visible:ring-brand/15 data-[size=default]:h-10 w-full justify-between rounded-lg px-3 text-left text-[13.5px] font-medium data-placeholder:text-ink-muted focus-visible:ring-[3px]"
        >
          <SelectValue placeholder={placeholder}>
            {() =>
              selected ? (
                <span className="flex min-w-0 items-center gap-2">
                  <ToneDot tone={selected.tone} />
                  <span className="truncate">{selected.label}</span>
                </span>
              ) : (
                <span className="truncate text-ink-muted">{placeholder}</span>
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          align={align}
          sideOffset={6}
          alignItemWithTrigger={false}
          className="border-line bg-popover max-h-80 min-w-(--anchor-width) rounded-xl border p-1 shadow-lg"
        >
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="data-[selected]:bg-brand-soft rounded-lg py-2 pr-9 pl-2.5 text-[13.5px] focus:bg-brand-soft"
            >
              <span className="flex min-w-0 items-center gap-2">
                <ToneDot tone={option.tone} />
                <span className="min-w-0">
                  <span className="block truncate">{option.label}</span>
                  {option.description ? (
                    <span className="text-ink-muted block text-[11.5px] font-normal">
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * Select có ô tìm kiếm bên trong, dùng cho danh mục dài như tỉnh/phường.
 * Giữ cùng kích thước và màu với SimpleSelect.
 */
export function SearchableSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder = 'Tìm nhanh…',
  emptyLabel = 'Không có kết quả',
  className,
  ariaLabel,
  disabled,
}: {
  id?: string;
  value: string | null;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = value ? options.find((option) => option.value === value) : undefined;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const term = normalizeSearch(query.trim());
    if (!term) return options;
    return options.filter(
      (option) =>
        normalizeSearch(option.label).includes(term) ||
        normalizeSearch(option.description ?? '').includes(term),
    );
  }, [options, query]);

  function choose(next: string) {
    onValueChange(next);
    setOpen(false);
    setQuery('');
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'border-line-strong bg-surface text-ink hover:border-ink-muted focus-visible:border-brand focus-visible:ring-brand/15 flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 text-left text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
          open && 'border-brand ring-brand/15 ring-[3px]',
        )}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <ToneDot tone={selected.tone} />
            <span className="truncate">{selected.label}</span>
          </span>
        ) : (
          <span className="truncate text-ink-muted">{placeholder}</span>
        )}
        <ChevronDown
          className={cn('text-ink-muted size-4 shrink-0 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open ? (
        <div className="border-line bg-popover absolute z-50 mt-1.5 w-full rounded-xl border p-1 shadow-xl">
          <div className="relative m-1">
            <Search className="text-ink-muted pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="border-line bg-surface text-ink placeholder:text-faint h-9 w-full rounded-lg border pr-3 pl-8 text-[13px] outline-none focus:border-brand focus:ring-brand/15 focus:ring-[3px]"
            />
          </div>
          <div role="listbox" className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="text-ink-muted px-3 py-4 text-center text-xs">{emptyLabel}</p>
            ) : (
              filtered.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => choose(option.value)}
                    className={cn(
                      'hover:bg-surface-alt flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13.5px]',
                      isSelected && 'bg-brand-soft text-brand',
                    )}
                  >
                    <ToneDot tone={option.tone} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{option.label}</span>
                      {option.description ? (
                        <span className="text-ink-muted block text-[11.5px] font-normal">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <span className="text-brand shrink-0 text-xs font-semibold">Đang chọn</span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function parseIsoDate(value: string | undefined): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');

  if (!match) {
    return undefined;
  }

  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

type DateInputChangeEvent = { target: { value: string } };

export function DateInput({
  className,
  value,
  placeholder = 'dd/mm/yyyy',
  id,
  onChange,
  min,
  max,
  disabled,
  'aria-label': ariaLabel,
}: {
  className?: string;
  value?: string | number | readonly string[];
  placeholder?: string;
  id?: string;
  onChange?: (event: DateInputChangeEvent) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const iso = typeof value === 'string' ? value : '';
  const selected = parseIsoDate(iso);
  const minDate = parseIsoDate(min);
  const maxDate = parseIsoDate(max);
  const startMonth = new Date(1900, 0, 1);
  const endMonth = new Date(new Date().getFullYear() + 10, 11, 31);

  function emit(next: string) {
    onChange?.({ target: { value: next } });
  }

  function select(date: Date | undefined) {
    if (!date) {
      return;
    }

    emit(toDateInput(date));
    setOpen(false);
  }

  return (
    <div className={cn('relative', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel ?? 'Chọn ngày'}
          className="border-line-strong bg-surface text-ink focus-visible:border-brand focus-visible:ring-brand/15 flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:bg-surface-alt disabled:text-ink-muted"
        >
          <span className={iso ? undefined : 'text-ink-muted'}>
            {iso ? formatDateOnly(iso) : placeholder}
          </span>
          <CalendarDays className="text-ink-muted size-4" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={select}
            locale={vi}
            captionLayout="dropdown"
            startMonth={startMonth}
            endMonth={endMonth}
            disabled={[
              ...(minDate ? [{ before: minDate }] : []),
              ...(maxDate ? [{ after: maxDate }] : []),
            ]}
          />
          <div className="border-line flex items-center justify-between border-t px-3 py-2">
            <button
              type="button"
              className="text-brand cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold hover:underline"
              onClick={() => select(new Date())}
            >
              Hôm nay
            </button>
            {iso ? (
              <button
                type="button"
                className="text-ink-muted hover:text-danger cursor-pointer border-0 bg-transparent p-0 text-xs"
                onClick={() => {
                  emit('');
                  setOpen(false);
                }}
              >
                Xóa
              </button>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

type FieldProps = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function Field({ id, label, hint, error, required, className, children }: FieldProps) {
  return (
    <div
      className={cn(
        'mb-3.5 flex flex-col gap-1.5',
        error &&
          '[&_input]:border-destructive [&_textarea]:border-destructive [&_[data-slot=select-trigger]]:border-destructive',
        className,
      )}
    >
      <Label htmlFor={id} className="text-ink-soft text-xs font-semibold">
        {label}
        {required ? (
          <span className="text-danger ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p className="text-danger text-xs" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-ink-muted text-xs">{hint}</p>
      ) : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
      <div>
        <h1 className="text-[clamp(23px,2vw,28px)] leading-tight font-bold tracking-[-0.03em]">{title}</h1>
        {description ? <p className="text-ink-muted mt-1.5 max-w-[68ch]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2.5">{actions}</div> : null}
    </header>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-line bg-surface mb-4 rounded-2xl border p-4 shadow-[0_1px_2px_rgba(19,25,22,0.04)] lg:p-5">
      <header className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div>
          <h2 className="text-[16.5px] font-semibold tracking-[-0.01em]">{title}</h2>
          {description ? <p className="text-ink-muted mt-1 text-[13px]">{description}</p> : null}
        </div>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: SelectTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ShadcnBadge
      variant="outline"
      className={cn(
        'inline-flex h-5 gap-1.5 px-2 py-0.5 text-[11.5px] font-semibold',
        tone === 'neutral' && 'border-line bg-surface-alt text-ink-soft',
        tone === 'ok' && 'border-[#b7dcc9] bg-success-soft text-success',
        tone === 'warn' && 'border-[#ecd6a9] bg-warn-soft text-warn',
        tone === 'off' && 'border-line bg-muted text-ink-muted',
        tone === 'info' && 'border-[#c6d7f0] bg-info-soft text-info',
        tone === 'danger' && 'border-[#e8c2bd] bg-danger-soft text-danger',
        className,
      )}
    >
      <ToneDot tone={tone ?? 'neutral'} />
      {children}
    </ShadcnBadge>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      className="border-danger/40 bg-danger-soft mb-4 flex gap-2.5 rounded-lg border px-3.5 py-3 text-[#7f2721]"
      role="alert"
    >
      <AlertIcon />
      <div>
        <p>{message}</p>
        {onRetry ? (
          <button
            type="button"
            className="text-brand mt-1 cursor-pointer border-0 bg-transparent p-0 text-xs underline underline-offset-[3px]"
            onClick={onRetry}
          >
            Thử lại
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function Loading({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return (
    <div className="text-ink-muted flex items-center gap-2.5 py-4" role="status">
      <span className="bg-brand h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
      {label}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="py-7">
      <p className="mb-1 font-semibold">{title}</p>
      <p className="text-ink-muted">{body}</p>
    </div>
  );
}

export function NoAccess() {
  return (
    <div className="max-w-[48ch] py-12" role="alert">
      <p className="mb-1.5 text-xl font-semibold">Không đủ quyền</p>
      <p className="text-ink-muted">Tài khoản của bạn không có quyền cho màn hình này.</p>
    </div>
  );
}

export function CopyButton({ value, label = 'Sao chép' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className="text-brand inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-xs hover:underline hover:underline-offset-[3px]"
      onClick={() => void copy()}
      title={label}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span>{copied ? 'Đã chép' : label}</span>
    </button>
  );
}

type IconProps = { className?: string };

function svg(children: ReactNode) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function BuildingIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21" />
      <path d="M15 10h3.5A1.5 1.5 0 0 1 20 11.5V21" />
      <path d="M3 21h18M7.5 8h4M7.5 12h4M7.5 16h4" />
    </g>,
  );
}

export function UsersIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6S13.9 16 14.5 19" />
      <path d="M16 6.2a3 3 0 0 1 0 5.6M17.5 14.8c1.7.5 2.7 1.9 3 4.2" />
    </g>,
  );
}

export function ShieldIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M12 3.5 19 6v5.5c0 4-2.9 7.3-7 9-4.1-1.7-7-5-7-9V6l7-2.5Z" />
      <path d="m9 12 2 2 4-4" />
    </g>,
  );
}

export function PlusIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M12 5v14M5 12h14" />
    </g>,
  );
}

export function ContractIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path d="M14 3.5V8h4M9 12h6M9 15.5h6M9 19h4" />
    </g>,
  );
}

export function DoorIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M5 21V6.2a1 1 0 0 1 .8-1l9-1.8a1 1 0 0 1 1.2 1V21" />
      <path d="M3 21h18M12.5 12v.3" />
    </g>,
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </g>,
  );
}

export function LogoutIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M14 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M9 8l-4 4 4 4M5 12h10" />
    </g>,
  );
}

export function CopyIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5A1.5 1.5 0 0 0 5.5 15" />
    </g>,
  );
}

export function CheckIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </g>,
  );
}

export function AlertIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M12 4 3.5 19.5h17L12 4Z" />
      <path d="M12 10v4.2M12 17.2v.3" />
    </g>,
  );
}

export function CloseIcon({ className }: IconProps) {
  return svg(
    <g className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </g>,
  );
}
