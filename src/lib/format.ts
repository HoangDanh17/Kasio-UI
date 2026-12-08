const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const moneyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 2,
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** `DateOnly` từ API có dạng yyyy-MM-dd; parse theo giờ địa phương để không lệch ngày. */
export function formatDateOnly(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return formatDate(value);
  }

  return dateFormatter.format(
    new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
}

export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

export function formatMoney(amount: number): string {
  return moneyFormatter.format(amount);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatArea(area: number): string {
  return `${numberFormatter.format(area)} m²`;
}

export function formatWardProvince(ward: string | null, province: string | null): string {
  const parts = [ward, province].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function toDateInput(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addMonths(value: Date, months: number): Date {
  const next = new Date(value);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function splitList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function joinList(values: string[] | null | undefined): string {
  return values?.join(', ') ?? '';
}

/** So khớp không phân biệt hoa/thường và dấu tiếng Việt. */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Mô tả cách tính điện/nước: chỉ số trước → sau, tiêu thụ × đơn giá. */
export function meterBreakdown(
  previous: number,
  current: number,
  usage: number,
  unitPrice: number,
  unitLabel: string,
): string | undefined {
  if (usage <= 0) return undefined;

  const formula = `${formatNumber(usage)} ${unitLabel} × ${formatMoney(unitPrice)}`;
  return previous > 0 || current > 0
    ? `Chỉ số ${formatNumber(previous)} → ${formatNumber(current)} · ${formula}`
    : formula;
}
