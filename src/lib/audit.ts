const ACTION_LABELS: Record<string, string> = {
  'ConditionReport.Created': 'Tạo biên bản hiện trạng',
  'ConditionReport.Updated': 'Cập nhật biên bản hiện trạng',
  'ConditionReport.Submitted': 'Gửi biên bản hiện trạng',
  'ConditionReport.RenterConfirmed': 'Người thuê xác nhận biên bản',
  'ConditionReport.RenterDisputed': 'Người thuê phản hồi biên bản',
  'ConditionReport.Locked': 'Khóa biên bản hiện trạng',
  'Invoice.Created': 'Tạo hóa đơn',
  'Invoice.RenterConfirmed': 'Người thuê xác nhận hóa đơn',
  'Invoice.RenterDisputed': 'Người thuê phản hồi hóa đơn',
  'Invoice.DisputeResponded': 'Chủ trọ trả lời phản hồi',
  'Invoice.DueDateExtended': 'Gia hạn ngày thanh toán',
  'Invoice.PaymentSubmitted': 'Người thuê gửi thanh toán',
  'Invoice.PaymentConfirmed': 'Xác nhận thanh toán',
  'Invoice.MarkedOverdue': 'Đánh dấu quá hạn',
  'Invoice.Voided': 'Hủy hóa đơn',
  'Invoice.UnconfirmedIssued': 'Phát hành hóa đơn chưa xác nhận',
  'Lease.Created': 'Tạo hợp đồng',
  'Lease.Activated': 'Hợp đồng có hiệu lực',
  'Lease.Cancelled': 'Hủy hợp đồng',
  'Lease.Renewed': 'Gia hạn hợp đồng',
  'Lease.Terminated': 'Chấm dứt hợp đồng',
  'Lease.EndingSoon': 'Hợp đồng sắp hết hạn',
  'Lease.HandoverRecorded': 'Ghi nhận bàn giao',
  'LeaseTemplate.Created': 'Tạo mẫu hợp đồng',
  'LeaseTemplate.Published': 'Áp dụng mẫu hợp đồng',
  'LeaseTemplate.Archived': 'Ngưng mẫu hợp đồng',
  'Listing.Created': 'Tạo tin đăng',
  'Listing.Updated': 'Cập nhật tin đăng',
  'Listing.Approved': 'Duyệt tin đăng',
  'Listing.Rejected': 'Từ chối tin đăng',
  'Listing.Closed': 'Gỡ tin đăng',
  'ViewingRequest.Created': 'Tạo yêu cầu xem phòng',
  'ViewingRequest.StatusChanged': 'Cập nhật yêu cầu xem phòng',
  'MeterReading.Created': 'Ghi chỉ số điện nước',
  'MeterReading.Updated': 'Cập nhật chỉ số điện nước',
  'MeterReading.Submitted': 'Gửi chỉ số điện nước',
  'MeterReading.Confirmed': 'Người thuê xác nhận chỉ số',
  'MeterReading.Disputed': 'Người thuê phản hồi chỉ số',
  'MeterReading.DisputeResponded': 'Chủ trọ trả lời phản hồi chỉ số',
  'Property.Created': 'Tạo cơ sở',
  'Property.Updated': 'Cập nhật cơ sở',
  'Property.Archived': 'Lưu trữ cơ sở',
  'Role.Created': 'Tạo vai trò',
  'Role.Updated': 'Cập nhật vai trò',
  'Role.Deleted': 'Xóa vai trò',
  'Role.PermissionGranted': 'Cấp quyền cho vai trò',
  'Role.PermissionRemoved': 'Thu hồi quyền của vai trò',
  'Room.Created': 'Tạo phòng',
  'Room.Updated': 'Cập nhật phòng',
  'Room.StatusChanged': 'Đổi trạng thái phòng',
  'Tenant.Created': 'Tạo nhà trọ',
  'Tenant.OwnerAssigned': 'Gắn chủ sở hữu',
  'Tenant.StatusChanged': 'Đổi trạng thái nhà trọ',
  'Tenant.AutoApproveChanged': 'Đổi chế độ tự duyệt tin',
  'Ticket.Created': 'Tạo báo hư hỏng',
  'Ticket.StatusChanged': 'Cập nhật báo hư hỏng',
  'Ticket.MessageSent': 'Gửi tin nhắn hỗ trợ',
  'User.Created': 'Tạo tài khoản',
  'User.Deactivated': 'Khóa tài khoản',
  'User.Reactivated': 'Mở khóa tài khoản',
  'User.PasswordChanged': 'Đổi mật khẩu',
  'User.TenantAssigned': 'Gắn tài khoản vào nhà trọ',
  'User.AssignRole': 'Đổi vai trò tài khoản',
  'UserPermission.Granted': 'Cấp quyền tài khoản',
  'UserPermission.Denied': 'Từ chối quyền tài khoản',
  'UserPermission.Removed': 'Thu hồi quyền tài khoản',
};

const ENTITY_LABELS: Record<string, string> = {
  ConditionReport: 'Biên bản',
  Invoice: 'Hóa đơn',
  Lease: 'Hợp đồng',
  LeaseTemplate: 'Mẫu hợp đồng',
  Listing: 'Tin đăng',
  ViewingRequest: 'Yêu cầu xem',
  MeterReading: 'Chỉ số',
  Property: 'Cơ sở',
  Role: 'Vai trò',
  Room: 'Phòng',
  Tenant: 'Nhà trọ',
  Ticket: 'Báo hư hỏng',
  User: 'Tài khoản',
  UserPermission: 'Quyền tài khoản',
};

/** Nhãn tiếng Việt cho hành động audit; giữ nguyên mã gốc để vẫn tra cứu được. */
export function auditActionLabel(eventType: string): string {
  return ACTION_LABELS[eventType] ?? eventType;
}

export function auditEntityLabel(entityType: string): string {
  return ENTITY_LABELS[entityType] ?? entityType;
}

export function auditResultLabel(result: string): string {
  if (result === 'Success' || result === 'Succeeded') return 'Thành công';
  if (result === 'Failure' || result === 'Failed') return 'Thất bại';
  return result;
}
