import { ApiError, messageOf } from '@/api/client';
import { AlertIcon } from '@/components/ui';
import { cn } from '@/lib/utils';

/** Lỗi form đặt ngay trên hàng nút hành động, nêu rõ từng trường sai. */
export function FormError({
  error,
  message,
  labels,
  className,
  onRetry,
}: {
  error?: unknown;
  message?: string | null;
  labels?: Record<string, string>;
  className?: string;
  onRetry?: () => void;
}) {
  const fields = error instanceof ApiError ? error.fields : undefined;
  const entries = fields
    ? Object.entries(fields)
        .filter(([, messages]) => messages.length > 0)
        .map(([key, messages]) => ({
          key,
          label: labels?.[key] ?? labels?.[key.split('.').pop() ?? key] ?? labelOf(key),
          message: messages[0],
        }))
    : [];

  const title = message ?? (entries.length > 0 ? 'Một số trường chưa hợp lệ.' : error ? messageOf(error) : null);

  if (!title) {
    return null;
  }

  return (
    <div
      className={cn(
        'border-danger/40 bg-danger-soft mb-4 flex gap-2.5 rounded-xl border px-3.5 py-3 text-[#7f2721]',
        className,
      )}
      role="alert"
    >
      <span className="mt-0.5 shrink-0">
        <AlertIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{title}</p>
        {entries.length > 0 ? (
          <ul className="mt-1.5 mb-0 list-disc space-y-0.5 pl-4 text-[12px]">
            {entries.map((entry) => (
              <li key={entry.key}>
                <strong>{entry.label}:</strong> {entry.message}
              </li>
            ))}
          </ul>
        ) : null}
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="text-brand mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold underline underline-offset-[3px]"
          >
            Thử lại
          </button>
        ) : null}
      </div>
    </div>
  );
}

function labelOf(key: string): string {
  const last = key.split('.').pop() ?? key;
  return last
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase());
}

