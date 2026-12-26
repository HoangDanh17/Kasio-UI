import { formatDateOnly, formatMoney, formatNumber } from '@/lib/format';

export type LeaseTemplateValues = {
  ownerName: string;
  ownerPhone: string;
  tenantName: string;
  propertyName: string;
  propertyAddress: string;
  roomCode: string;
  roomArea: number;
  renterFullName: string;
  renterGender: string;
  renterDob: string;
  renterIdNumber: string;
  renterPhone: string;
  renterEmail: string;
  renterAddress: string;
  startDate: string;
  endDate: string;
  rent: number;
  deposit: number;
  billingCycle: string;
  paymentDueDay: number;
  leaseId?: string;
  createdAt?: string;
};

export const LEASE_TEMPLATE_TOKENS: { token: string; label: string }[] = [
  { token: '{{BEN_A}}', label: 'Họ tên chủ trọ (Bên A)' },
  { token: '{{DIEN_THOAI_A}}', label: 'Điện thoại chủ trọ' },
  { token: '{{TEN_NHA_TRO}}', label: 'Tên nhà trọ' },
  { token: '{{TEN_CO_SO}}', label: 'Tên cơ sở' },
  { token: '{{DIA_CHI_CO_SO}}', label: 'Địa chỉ cơ sở' },
  { token: '{{MA_PHONG}}', label: 'Mã phòng' },
  { token: '{{DIEN_TICH}}', label: 'Diện tích phòng' },
  { token: '{{BEN_B}}', label: 'Họ tên người thuê (Bên B)' },
  { token: '{{GIOI_TINH_B}}', label: 'Giới tính người thuê' },
  { token: '{{NGAY_SINH_B}}', label: 'Ngày sinh người thuê' },
  { token: '{{CCCD_B}}', label: 'Số CCCD người thuê' },
  { token: '{{DIEN_THOAI_B}}', label: 'Điện thoại người thuê' },
  { token: '{{EMAIL_B}}', label: 'Email người thuê' },
  { token: '{{DIA_CHI_B}}', label: 'Địa chỉ thường trú người thuê' },
  { token: '{{NGAY_BAT_DAU}}', label: 'Ngày bắt đầu thuê' },
  { token: '{{NGAY_KET_THUC}}', label: 'Ngày kết thúc thuê' },
  { token: '{{GIA_THUE}}', label: 'Giá thuê hằng tháng' },
  { token: '{{TIEN_COC}}', label: 'Tiền cọc' },
  { token: '{{CHU_KY_THANH_TOAN}}', label: 'Chu kỳ thanh toán' },
  { token: '{{NGAY_DEN_HAN}}', label: 'Ngày đến hạn thanh toán' },
  { token: '{{MA_HOP_DONG}}', label: 'Mã hợp đồng' },
  { token: '{{NGAY_LAP}}', label: 'Ngày lập hợp đồng' },
];

const BLANK = '……………………';

function safeFormatDate(value: string): string {
  if (!value) return BLANK;
  try {
    return formatDateOnly(value);
  } catch {
    return BLANK;
  }
}

export function buildLeaseTemplateValues(
  values: Partial<LeaseTemplateValues>,
): Record<string, string> {
  const rent = Number(values.rent) || 0;
  const deposit = Number(values.deposit) || 0;
  const dueDay = Number(values.paymentDueDay) || 1;

  return {
    BEN_A: values.ownerName?.trim() || BLANK,
    DIEN_THOAI_A: values.ownerPhone?.trim() || BLANK,
    TEN_NHA_TRO: values.tenantName?.trim() || '',
    TEN_CO_SO: values.propertyName?.trim() || BLANK,
    DIA_CHI_CO_SO: values.propertyAddress?.trim() || BLANK,
    MA_PHONG: values.roomCode?.trim() || BLANK,
    DIEN_TICH: values.roomArea
      ? `${formatNumber(values.roomArea)} m²`
      : BLANK,
    BEN_B: values.renterFullName?.trim() || BLANK,
    GIOI_TINH_B: values.renterGender || BLANK,
    NGAY_SINH_B: safeFormatDate(values.renterDob ?? ''),
    CCCD_B: values.renterIdNumber?.trim() || BLANK,
    DIEN_THOAI_B: values.renterPhone?.trim() || BLANK,
    EMAIL_B: values.renterEmail?.trim() || BLANK,
    DIA_CHI_B: values.renterAddress?.trim() || BLANK,
    NGAY_BAT_DAU: safeFormatDate(values.startDate ?? ''),
    NGAY_KET_THUC: safeFormatDate(values.endDate ?? ''),
    GIA_THUE: rent > 0 ? `${formatMoney(rent)}/tháng` : BLANK,
    TIEN_COC: deposit > 0 ? formatMoney(deposit) : BLANK,
    CHU_KY_THANH_TOAN: values.billingCycle || 'Hàng tháng',
    NGAY_DEN_HAN: `ngày ${dueDay} hằng tháng`,
    MA_HOP_DONG: values.leaseId?.trim() || '……………………',
    NGAY_LAP: values.createdAt
      ? safeFormatDate(values.createdAt.slice(0, 10))
      : formatDateOnly(new Date().toISOString().slice(0, 10)),
  };
}

export function renderLeaseTemplate(
  body: string,
  values: Partial<LeaseTemplateValues>,
): string {
  const tokens = buildLeaseTemplateValues(values);
  return body.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key: string) => tokens[key] || BLANK);
}

export const SAMPLE_LEASE_TEMPLATE_VALUES: LeaseTemplateValues = {
  ownerName: 'Nguyễn Văn Chủ',
  ownerPhone: '0901 234 567',
  tenantName: 'Nhà trọ Kasio',
  propertyName: 'Kasio House',
  propertyAddress: '123 Đường Mẫu, Phường Bến Thành, TP. Hồ Chí Minh',
  roomCode: 'P101',
  roomArea: 25,
  renterFullName: 'Trần Văn Khách',
  renterGender: 'Nam',
  renterDob: '1998-05-12',
  renterIdNumber: '079098012345',
  renterPhone: '0912 345 678',
  renterEmail: 'khach@example.com',
  renterAddress: '45 Đường Mẫu, Phường Bến Nghé, TP. Hồ Chí Minh',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  rent: 3500000,
  deposit: 3500000,
  billingCycle: 'Hàng tháng',
  paymentDueDay: 1,
  createdAt: '2026-01-01',
};
