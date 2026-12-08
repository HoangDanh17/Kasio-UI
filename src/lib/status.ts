import type {
  InvoiceStatus,
  LeaseStatus,
  LeaseTemplateScope,
  LeaseTemplateStatus,
  PropertyStatus,
  RoomStatus,
  TenantStatus,
  TicketPriority,
  TicketStatus,
} from '@/api/types';

export type Tone = 'neutral' | 'ok' | 'warn' | 'off' | 'info' | 'danger';

type StatusMeta = { label: string; tone: Tone };

export const LEASE_STATUS: Record<LeaseStatus, StatusMeta> = {
  Draft: { label: 'Nháp', tone: 'neutral' },
  PendingRenterSignature: { label: 'Chờ người thuê xác nhận', tone: 'warn' },
  Active: { label: 'Đang hiệu lực', tone: 'ok' },
  EndingSoon: { label: 'Sắp hết hạn', tone: 'warn' },
  Terminated: { label: 'Đã chấm dứt', tone: 'off' },
  Cancelled: { label: 'Đã hủy', tone: 'danger' },
};

export const LEASE_STATUS_OPTIONS = (
  Object.keys(LEASE_STATUS) as LeaseStatus[]
).map((value) => ({ value, label: LEASE_STATUS[value].label }));

export const ROOM_STATUS: Record<RoomStatus, StatusMeta> = {
  Vacant: { label: 'Trống', tone: 'ok' },
  Reserved: { label: 'Đã giữ chỗ', tone: 'info' },
  Occupied: { label: 'Đang thuê', tone: 'ok' },
  Ending: { label: 'Sắp trả phòng', tone: 'warn' },
  Maintenance: { label: 'Bảo trì', tone: 'danger' },
};

/** Chỉ các chuyển trạng thái domain Room cho phép; giữ UI khỏi gọi PUT chắc chắn 409. */
const ROOM_TRANSITIONS: Record<RoomStatus, RoomStatus[]> = {
  Vacant: ['Vacant', 'Reserved', 'Occupied', 'Maintenance'],
  Reserved: ['Reserved', 'Vacant', 'Occupied'],
  Occupied: ['Occupied', 'Ending'],
  Ending: ['Ending', 'Vacant'],
  Maintenance: ['Maintenance', 'Vacant'],
};

export function roomStatusOptions(current: RoomStatus) {
  return ROOM_TRANSITIONS[current].map((value) => ({
    value,
    label: ROOM_STATUS[value].label,
  }));
}

export const TEMPLATE_STATUS: Record<LeaseTemplateStatus, StatusMeta> = {
  Draft: { label: 'Nháp', tone: 'neutral' },
  Published: { label: 'Đang áp dụng', tone: 'ok' },
  Archived: { label: 'Ngưng áp dụng', tone: 'off' },
};

export const TEMPLATE_SCOPE: Record<LeaseTemplateScope, string> = {
  System: 'Mẫu hệ thống',
  Tenant: 'Mẫu của nhà trọ',
};

export const TENANT_STATUS: Record<TenantStatus, StatusMeta> = {
  Active: { label: 'Hoạt động', tone: 'ok' },
  Suspended: { label: 'Tạm ngưng', tone: 'danger' },
};

export const PROPERTY_STATUS: Record<PropertyStatus, StatusMeta> = {
  Active: { label: 'Hoạt động', tone: 'ok' },
  Archived: { label: 'Lưu trữ', tone: 'off' },
};

export const GENDER_LABELS = ['Nam', 'Nữ'];

export const INVOICE_STATUS: Record<InvoiceStatus, StatusMeta> = {
  PendingRenterConfirmation: { label: 'Chờ người thuê xác nhận', tone: 'warn' },
  Issued: { label: 'Chưa thanh toán', tone: 'info' },
  PaymentSubmitted: { label: 'Chờ xác nhận chuyển khoản', tone: 'info' },
  Paid: { label: 'Đã thanh toán', tone: 'ok' },
  Overdue: { label: 'Quá hạn', tone: 'danger' },
  Disputed: { label: 'Người thuê phản hồi', tone: 'warn' },
  Void: { label: 'Đã hủy', tone: 'off' },
};

export const INVOICE_STATUS_OPTIONS = (
  Object.keys(INVOICE_STATUS) as InvoiceStatus[]
).map((value) => ({ value, label: INVOICE_STATUS[value].label }));

export const TICKET_STATUS: Record<TicketStatus, StatusMeta> = {
  Open: { label: 'Mới', tone: 'danger' },
  InProgress: { label: 'Đang xử lý', tone: 'info' },
  Resolved: { label: 'Đã xử lý', tone: 'ok' },
  Closed: { label: 'Đã đóng', tone: 'off' },
};

export const TICKET_STATUS_OPTIONS = (
  Object.keys(TICKET_STATUS) as TicketStatus[]
).map((value) => ({ value, label: TICKET_STATUS[value].label }));

export const TICKET_PRIORITY: Record<TicketPriority, StatusMeta> = {
  Low: { label: 'Thấp', tone: 'off' },
  Normal: { label: 'Bình thường', tone: 'info' },
  High: { label: 'Cao', tone: 'danger' },
};

export const TICKET_PRIORITY_OPTIONS = (
  Object.keys(TICKET_PRIORITY) as TicketPriority[]
).map((value) => ({ value, label: TICKET_PRIORITY[value].label }));

/** Chỉ các chuyển trạng thái domain Ticket cho phép. */
const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  Open: ['Open', 'InProgress', 'Resolved', 'Closed'],
  InProgress: ['InProgress', 'Resolved', 'Closed'],
  Resolved: ['Resolved', 'InProgress', 'Closed'],
  Closed: ['Closed'],
};

export function ticketStatusOptions(current: TicketStatus) {
  return TICKET_TRANSITIONS[current].map((value) => ({
    value,
    label: TICKET_STATUS[value].label,
  }));
}
