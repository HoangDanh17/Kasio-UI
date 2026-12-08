export type TokenResponse = {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
};

export type RenterOtpRequestedResponse = {
  expiresInSeconds: number;
  resendAfterSeconds: number;
};

export type Gender = 0 | 1;

export type UserResponse = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  address: string;
  gender: Gender;
  dob: string;
  roleId: string;
  tenantId: string | null;
  roleName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PermissionState = {
  id: string;
  name: string;
  displayName: string;
  fromRole: boolean;
  setting: string;
  hasPermission: boolean;
};

export type RolePermission = {
  id: string;
  name: string;
  group: string;
  isSensitive: boolean;
  ownerReserved: boolean;
};

export type RoleResponse = {
  id: string;
  name: string;
  tenantId: string | null;
  isSystem: boolean;
  permissions: RolePermission[];
};

export type PagedResponse<T> = {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  items: T[];
};

export type TenantStatus = 'Active' | 'Suspended';

export type PlatformTenantResponse = {
  id: string;
  name: string;
  status: TenantStatus;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  propertyCount: number;
};

export type TenantResponse = {
  id: string;
  name: string;
  ownerUserId: string | null;
  status: TenantStatus;
  statusReason: string | null;
  autoApprove: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PropertyStatus = 'Active' | 'Archived';

export type PropertyResponse = {
  id: string;
  tenantId: string;
  name: string;
  address: string;
  province: string;
  ward: string;
  amenities: string[];
  rules: string | null;
  notes: string | null;
  status: PropertyStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoomStatus = 'Vacant' | 'Reserved' | 'Occupied' | 'Ending' | 'Maintenance';

export type RoomAmenity = {
  name: string;
  quantity: number;
};

export type RoomResponse = {
  id: string;
  tenantId: string;
  propertyId: string;
  code: string;
  area: number;
  rent: number;
  deposit: number;
  amenities: RoomAmenity[];
  images: string[];
  status: RoomStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type LeaseStatus =
  | 'Draft'
  | 'PendingRenterSignature'
  | 'Active'
  | 'EndingSoon'
  | 'Terminated'
  | 'Cancelled';

export type LeaseResponse = {
  id: string;
  tenantId: string;
  roomId: string;
  roomCode: string | null;
  propertyName: string | null;
  representativeUserId: string | null;
  representativeFullName: string | null;
  representativeEmail: string | null;
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterAddress: string;
  startDate: string;
  endDate: string;
  rent: number;
  deposit: number;
  billingCycle: string;
  paymentDueDay: number;
  templateId: string;
  templateVersion: number;
  currentRevisionNo: number;
  status: LeaseStatus;
  version: number;
  handoverAt: string | null;
  terminatedAt: string | null;
  terminationReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeaseTemplateStatus = 'Draft' | 'Published' | 'Archived';
export type LeaseTemplateScope = 'System' | 'Tenant';

export type LeaseTemplateResponse = {
  id: string;
  scope: LeaseTemplateScope;
  tenantId: string | null;
  code: string;
  name: string;
  version: number;
  body: string;
  status: LeaseTemplateStatus;
  createdAt: string;
  publishedAt: string | null;
  archivedAt: string | null;
};

export type CreatedTenantResponse = {
  tenantId: string;
  propertyId: string;
  ownerUserId: string;
  createdAt: string;
};

export type AssignOwnerPayload = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
  gender: Gender;
  dob: string;
};

export type CreatePropertyPayload = {
  name: string;
  address: string;
  province: string;
  ward: string;
  amenities: string[];
  rules: string | null;
  notes: string | null;
};

export type CreateTenantPayload = {
  tenantName: string;
  property: CreatePropertyPayload;
  owner: AssignOwnerPayload;
};

export type CreateUserPayload = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
  gender: Gender;
  dob: string;
  roleId: string;
};

export type CreateRoomPayload = {
  code: string;
  area: number;
  rent: number;
  deposit: number;
  amenities: RoomAmenity[];
  images?: string[];
};

export type UpdateRoomPayload = CreateRoomPayload & {
  status: RoomStatus;
};

export type CreateLeasePayload = {
  roomId: string;
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterAddress: string;
  renterGender: Gender;
  renterDob: string;
  templateId: string;
  startDate: string;
  endDate: string;
  rent: number;
  deposit: number;
  billingCycle: string;
  paymentDueDay: number;
};

export type RenewLeasePayload = {
  endDate: string;
  rent: number;
  reason: string;
};

export type CreateLeaseTemplatePayload = {
  code: string;
  name: string;
  body: string;
};

export type InvoiceStatus =
  | 'PendingRenterConfirmation'
  | 'Issued'
  | 'PaymentSubmitted'
  | 'Paid'
  | 'Overdue'
  | 'Disputed'
  | 'Void';

export type InvoiceResponse = {
  id: string;
  tenantId: string;
  leaseId: string;
  roomId: string;
  roomCode: string;
  renterFullName: string;
  periodYear: number;
  periodMonth: number;
  roomRent: number;
  electricity: number;
  water: number;
  serviceFee: number;
  otherFee: number;
  electricityUsage: number;
  waterUsage: number;
  electricityPreviousReading: number;
  electricityCurrentReading: number;
  waterPreviousReading: number;
  waterCurrentReading: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  total: number;
  status: InvoiceStatus;
  dueDate: string;
  note: string | null;
  paymentProofUrl: string | null;
  disputeReason: string | null;
  ownerDisputeResponse: string | null;
  disputeRespondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
};

export type CreateInvoicePayload = {
  leaseId: string;
  periodYear: number;
  periodMonth: number;
  roomRent: number;
  electricity: number;
  water: number;
  serviceFee: number;
  otherFee: number;
  dueDate: string;
  note: string | null;
  electricityUsage?: number;
  waterUsage?: number;
  electricityUnitPrice?: number;
  waterUnitPrice?: number;
  electricityPreviousReading?: number;
  electricityCurrentReading?: number;
  waterPreviousReading?: number;
  waterCurrentReading?: number;
};

export type TicketStatus = 'Open' | 'InProgress' | 'Resolved' | 'Closed';
export type TicketPriority = 'Low' | 'Normal' | 'High';

export type TicketResponse = {
  id: string;
  tenantId: string;
  roomId: string;
  leaseId: string;
  roomCode: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};

export type InvoiceRoom = {
  roomId: string;
  roomCode: string;
};

export type TicketMessage = {
  id: string;
  ticketId: string;
  senderUserId: string;
  senderName: string;
  body: string;
  fromRenter: boolean;
  createdAt: string;
};

export type UploadedFile = {
  key: string;
  url: string;
};

export type CreateTicketPayload = {
  leaseId: string;
  title: string;
  description: string;
  priority: TicketPriority;
};

export type MonthlyRevenuePoint = {
  year: number;
  month: number;
  revenue: number;
  invoiceCount: number;
  paidInvoiceCount: number;
};

export type TenantOverview = {
  totalRooms: number;
  occupiedRooms: number;
  vacantRooms: number;
  maintenanceRooms: number;
  activeLeases: number;
  expiringLeases: number;
  revenueThisMonth: number;
  revenueThisYear: number;
  unpaidInvoiceCount: number;
  unpaidRoomCount: number;
  unpaidAmount: number;
  openTicketCount: number;
  monthlyRevenue: MonthlyRevenuePoint[];
};

export type PlatformTenantProperty = {
  id: string;
  name: string;
  address: string;
  province: string;
  ward: string;
  status: PropertyStatus;
  amenities: string[];
  rules: string | null;
  notes: string | null;
  roomCount: number;
  occupiedRoomCount: number;
};

export type PlatformTenantDetail = {
  id: string;
  name: string;
  status: TenantStatus;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  properties: PlatformTenantProperty[];
};
