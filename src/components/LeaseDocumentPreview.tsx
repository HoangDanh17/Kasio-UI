import { renderLeaseTemplate, type LeaseTemplateValues } from '@/lib/leaseTemplate';
import { cn } from '@/lib/utils';

const MONEY_PATTERN =
  /(\d[\d.,]*\s*(?:₫|đồng|VND|đ(?!\p{L})|%)(?:\s*\/\s*(?:tháng|năm|kWh|m³))?|\d[\d.,]*\s*(?:kWh|m³|m²))/gu;

function renderHighlighted(text: string) {
  const parts = text.split(MONEY_PATTERN);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

type LeaseDocumentPreviewProps = {
  body: string;
  values: Partial<LeaseTemplateValues>;
  title?: string;
  hint?: string;
  className?: string;
};

function classifyLine(line: string): 'title' | 'heading' | 'normal' | 'bullet' | 'blank' {
  const trimmed = line.trim();
  if (!trimmed) return 'blank';
  if (trimmed.startsWith('- ')) return 'bullet';
  if (
    trimmed === 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'
    || trimmed === 'Độc lập - Tự do - Hạnh phúc'
    || trimmed.startsWith('HỢP ĐỒNG THUÊ')
  ) {
    return 'title';
  }
  if (/^(Điều|ĐIỀU|PHẦN)\s/.test(trimmed)) return 'heading';
  return 'normal';
}

export function LeaseDocumentPreview({
  body,
  values,
  title = 'Bản hợp đồng hoàn chỉnh',
  hint = 'Xem trước · cập nhật theo biểu mẫu',
  className,
}: LeaseDocumentPreviewProps) {
  const rendered = renderLeaseTemplate(body, values).normalize('NFC');
  const lines = rendered.replace(/\r\n/g, '\n').split('\n');

  return (
    <div
      className={cn(
        'border-line bg-surface overflow-hidden rounded-xl border shadow-sm',
        className,
      )}
    >
      <div className="border-line bg-surface-alt/60 text-ink-muted flex flex-wrap items-center justify-between gap-1 border-b px-4 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase">
        <span>{title}</span>
        <span className="font-normal tracking-normal normal-case">{hint}</span>
      </div>
      <div className="max-h-[560px] overflow-y-auto px-5 py-6 sm:px-8">
        <article
          lang="vi"
          className="text-ink mx-auto max-w-[760px] font-sans text-[13.5px] leading-[1.75] break-words"
        >
          {lines.map((line, index) => {
            const kind = classifyLine(line);
            if (kind === 'blank') {
              return <div key={index} className="h-3" />;
            }
            if (kind === 'title') {
              return (
                <p
                  key={index}
                  className={cn(
                    'my-1 text-center font-semibold tracking-normal',
                    line.trim().startsWith('HỢP ĐỒNG')
                      ? 'mt-3 mb-2 text-[18px] tracking-[0.02em] uppercase'
                      : 'text-[13.5px]',
                  )}
                >
                  {line.trim()}
                </p>
              );
            }
            if (kind === 'heading') {
              return (
                <p key={index} className="mt-4 mb-1 font-bold">
                  {line.trim()}
                </p>
              );
            }
            if (kind === 'bullet') {
              const match = /^- ([^:]{1,120}):\s*(.+)$/.exec(line.trim());
              if (match) {
                return (
                  <p key={index} className="my-0.5 pl-4">
                    <span className="text-ink-muted">• {match[1]}: </span>
                    <strong className="text-ink font-semibold">
                      {renderHighlighted(match[2])}
                    </strong>
                  </p>
                );
              }
              return (
                <p key={index} className="my-0.5 pl-4">
                  {line.trim().replace(/^- /, '• ')}
                </p>
              );
            }
            return (
              <p key={index} className="my-1">
                {renderHighlighted(line.trim())}
              </p>
            );
          })}
        </article>
      </div>
    </div>
  );
}
