import type {
  InvoiceStatus,
  LeaseStatus,
  LeaseTemplateScope,
  LeaseTemplateStatus,
  ConditionLevel,
  ConditionReportStatus,
  ListingStatus,
  MeterReadingStatus,
  PropertyStatus,
  RoomStatus,
  TenantStatus,
  TicketPriority,
  TicketStatus,
  ViewingRequestStatus,
} from '@/api/types';

export type Tone = 'neutral' | 'ok' | 'warn' | 'off' | 'info' | 'danger';

type StatusMeta = { label: string; tone: Tone };

export const LEASE_STATUS: Record<LeaseStatus, StatusMeta> = {
  Draft: { label: 'Nháp', tone: 'neutral' },
  PendingRenterSignature: { label: 'Chờ người thuê xác nhận', tone: 'warn' },
  PendingActivation: { label: 'Chờ check-in & thanh toán kỳ đầu', tone: 'warn' },
  Active: { label: 'Đang hiệu lực', tone: 'ok' },
  EndingSoon: { label: 'Sắp hết hạn', tone: 'warn' },
  Terminated: { label: 'Đã chấm dứt', tone: 'off' },
  Cancelled: { label: 'Đã hủy', tone: 'danger' },
};

export const LEASE_STATUS_OPTIONS = (
  Object.keys(LEASE_STATUS) as LeaseStatus[]
).map((value) => ({
  value,
  label: LEASE_STATUS[value].label,
  tone: LEASE_STATUS[value].tone,
}));

export const ROOM_STATUS: Record<RoomStatus, StatusMeta> = {
  Vacant: { label: 'Trống', tone: 'ok' },
  Reserved: { label: 'Đã giữ chỗ', tone: 'warn' },
  Occupied: { label: 'Đang thuê', tone: 'info' },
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
).map((value) => ({
  value,
  label: INVOICE_STATUS[value].label,
  tone: INVOICE_STATUS[value].tone,
}));

export const METER_READING_STATUS: Record<MeterReadingStatus, StatusMeta> = {
  Draft: { label: 'Nháp', tone: 'neutral' },
  PendingRenter: { label: 'Chờ người thuê xác nhận', tone: 'warn' },
  Confirmed: { label: 'Đã xác nhận', tone: 'ok' },
  Disputed: { label: 'Người thuê phản hồi', tone: 'danger' },
};

export const TICKET_STATUS: Record<TicketStatus, StatusMeta> = {
  Open: { label: 'Mới', tone: 'danger' },
  InProgress: { label: 'Đang xử lý', tone: 'info' },
  Resolved: { label: 'Đã xử lý', tone: 'ok' },
  Closed: { label: 'Đã đóng', tone: 'off' },
};

export const TICKET_STATUS_OPTIONS = (
  (Object.keys(TICKET_STATUS) as TicketStatus[]).filter((value) => value !== 'Closed')
).map((value) => ({
  value,
  label: TICKET_STATUS[value].label,
  tone: TICKET_STATUS[value].tone,
}));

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
  Open: ['Open', 'InProgress', 'Resolved'],
  InProgress: ['InProgress', 'Resolved'],
  Resolved: ['Resolved', 'InProgress'],
  Closed: [],
};

export function ticketStatusOptions(current: TicketStatus) {
  return TICKET_TRANSITIONS[current].map((value) => ({
    value,
    label: TICKET_STATUS[value].label,
    tone: TICKET_STATUS[value].tone,
  }));
}

export const CONDITION_REPORT_STATUS: Record<ConditionReportStatus, StatusMeta> = {
  Draft: { label: 'Nháp', tone: 'neutral' },
  PendingRenter: { label: 'Chờ người thuê xác nhận', tone: 'warn' },
  Disputed: { label: 'Người thuê phản hồi', tone: 'danger' },
  Locked: { label: 'Đã khóa', tone: 'ok' },
};

export const CONDITION_LEVEL: Record<ConditionLevel, StatusMeta> = {
  Good: { label: 'Tốt', tone: 'ok' },
  Average: { label: 'Trung bình', tone: 'warn' },
  Damaged: { label: 'Hư hỏng', tone: 'danger' },
};

export const CONDITION_LEVEL_OPTIONS = (
  Object.keys(CONDITION_LEVEL) as ConditionLevel[]
).map((value) => ({ value, label: CONDITION_LEVEL[value].label }));

export const CONDITION_REPORT_TYPE: Record<'CheckIn' | 'CheckOut', string> = {
  CheckIn: 'Check-in',
  CheckOut: 'Check-out',
};

export const LISTING_STATUS: Record<ListingStatus, StatusMeta> = {
  PendingReview: { label: 'Chờ duyệt', tone: 'warn' },
  Published: { label: 'Đang hiển thị', tone: 'ok' },
  Rejected: { label: 'Bị từ chối', tone: 'danger' },
  Closed: { label: 'Đã gỡ', tone: 'off' },
};

export const LISTING_STATUS_OPTIONS = (
  Object.keys(LISTING_STATUS) as ListingStatus[]
).map((value) => ({
  value,
  label: LISTING_STATUS[value].label,
  tone: LISTING_STATUS[value].tone,
}));

export const VIEWING_STATUS: Record<ViewingRequestStatus, StatusMeta> = {
  New: { label: 'Mới', tone: 'warn' },
  Contacted: { label: 'Đã liên hệ', tone: 'info' },
  Scheduled: { label: 'Đã hẹn', tone: 'ok' },
  Completed: { label: 'Đã xem', tone: 'ok' },
  Closed: { label: 'Đã đóng', tone: 'off' },
  Cancelled: { label: 'Đã hủy', tone: 'danger' },
};

export const VIEWING_STATUS_OPTIONS = (
  Object.keys(VIEWING_STATUS) as ViewingRequestStatus[]
).map((value) => ({
  value,
  label: VIEWING_STATUS[value].label,
  tone: VIEWING_STATUS[value].tone,
}));
