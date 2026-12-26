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
  idNumber: string | null;
  gender: Gender;
  dob: string;
  roleId: string;
  tenantId: string | null;
  propertyId: string | null;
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
  electricityReading: number;
  waterReading: number;
  amenities: RoomAmenity[];
  images: string[];
  status: RoomStatus;
  activeLeaseId: string | null;
  representativeFullName: string | null;
  occupantCount: number;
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
  | 'Cancelled'
  | 'PendingActivation';

export type LeaseConfirmPreviewResponse = {
  leaseId: string;
  status: LeaseStatus;
  tenantName: string;
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterIdNumber: string;
  renterAddress: string;
  roomCode: string;
  roomArea: number;
  propertyName: string;
  propertyAddress: string;
  ownerFullName: string;
  ownerPhone: string;
  startDate: string;
  endDate: string;
  rent: number;
  deposit: number;
  billingCycle: string;
  paymentDueDay: number;
  templateName: string;
  renderedBody: string;
  createdAt: string;
};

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
  renterWard: string | null;
  renterProvince: string | null;
  renterIdNumber: string | null;
  renterGender: Gender;
  renterDob: string;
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
  passwordSetupToken?: string | null;
  terminationReason: string | null;
  checkInStatus?: string | null;
  initialInvoiceId?: string | null;
  initialInvoiceStatus?: string | null;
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
  phoneNumber: string;
  address: string;
  gender: Gender;
  dob: string;
  idNumber: string;
};

export type UpdateUserPayload = {
  fullName: string;
  phoneNumber: string;
  address: string;
  gender: Gender;
  dob: string;
  idNumber: string;
};

export type CreatePropertyPayload = {
  name: string;
  address: string;
  province: string;
  ward: string;
  amenities: string[];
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
  electricityReading: number;
  waterReading: number;
  amenities: RoomAmenity[];
  images?: string[];
};

export type UpdateRoomPayload = Omit<CreateRoomPayload, 'electricityReading' | 'waterReading'> & {
  status: RoomStatus;
};

export type RoomMeterReadingLog = {
  id: string;
  roomId: string;
  oldElectricityReading: number;
  newElectricityReading: number;
  oldWaterReading: number;
  newWaterReading: number;
  reason: string;
  changedByName: string;
  changedAt: string;
};

export type CreateLeasePayload = {
  roomId: string;
  renterFullName: string;
  renterEmail: string;
  renterPhone: string;
  renterAddress: string;
  renterWard: string;
  renterProvince: string;
  renterIdNumber: string;
  renterGender: Gender;
  renterDob: string;
  templateId: string;
  startDate: string;
  endDate: string;
  rent: number;
  deposit: number;
  billingCycle?: string;
};

export type UpdateLeaseRenterPayload = {
  renterFullName: string;
  renterPhone: string;
  renterAddress: string;
  renterWard: string;
  renterProvince: string;
  renterGender: Gender;
  renterDob: string;
  renterIdNumber: string;
};

export type InvoiceFeeItem = {
  name: string;
  amount: number;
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
  meterReadingId: string | null;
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
  unconfirmedReading: boolean;
  unconfirmedInvoice: boolean;
  dueDate: string;
  note: string | null;
  paymentProofUrl: string | null;
  paymentProofAmount: number | null;
  paymentProofTransferredAt: string | null;
  paymentProofTransactionCode: string | null;
  paymentProofNote: string | null;
  disputeReason: string | null;
  ownerDisputeResponse: string | null;
  disputeRespondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  otherFeeItems: InvoiceFeeItem[];
  isInitialPayment: boolean;
};

export type UpdateInvoicePayload = {
  roomRent: number;
  electricity: number;
  water: number;
  serviceFee: number;
  otherFee: number;
  otherFees: InvoiceFeeItem[];
  dueDate: string;
  note: string | null;
  electricityPreviousReading: number;
  electricityCurrentReading: number;
  waterPreviousReading: number;
  waterCurrentReading: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
};

export type CreateInvoicePayload = {
  leaseId: string;
  meterReadingId: string;
  roomRent: number;
  serviceFee: number;
  otherFee: number;
  otherFees?: InvoiceFeeItem[];
  dueDate: string;
  note: string | null;
};

export type MeterReadingStatus = 'Draft' | 'PendingRenter' | 'Confirmed' | 'Disputed';

export type MeterReadingResponse = {
  id: string;
  tenantId: string;
  leaseId: string;
  roomId: string;
  periodYear: number;
  periodMonth: number;
  electricityPreviousReading: number;
  electricityCurrentReading: number;
  waterPreviousReading: number;
  waterCurrentReading: number;
  electricityUsage: number;
  waterUsage: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  electricityPhotoUrl: string | null;
  waterPhotoUrl: string | null;
  meterReplaced: boolean;
  note: string | null;
  status: MeterReadingStatus;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  confirmedAt: string | null;
  disputeReason: string | null;
  ownerResponse: string | null;
  ownerRespondedAt: string | null;
};

export type SaveMeterReadingPayload = {
  periodYear: number;
  periodMonth: number;
  electricityPreviousReading: number;
  electricityCurrentReading: number;
  waterPreviousReading: number;
  waterCurrentReading: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  electricityPhotoUrl: string | null;
  waterPhotoUrl: string | null;
  meterReplaced: boolean;
  note: string | null;
};

export type CreateMeterReadingPayload = SaveMeterReadingPayload & {
  leaseId: string;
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
  photoUrls: string[];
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
  thumbnailUrl?: string | null;
};

export type CreateTicketPayload = {
  leaseId: string;
  title: string;
  description: string;
  priority: TicketPriority;
  photoUrls?: string[];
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
  statusReason: string | null;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerUserId: string | null;
  ownerPhone: string | null;
  ownerAddress: string | null;
  ownerIdNumber: string | null;
  ownerIsActive: boolean | null;
  autoApprove: boolean;
  properties: PlatformTenantProperty[];
};

export type ListingStatus = 'PendingReview' | 'Published' | 'Rejected' | 'Closed';
export type ListingRevisionStatus = 'PendingReview' | 'Approved' | 'Rejected';

export type ListingPhotoResponse = {
  id: string;
  url: string;
  isCover: boolean;
  sortOrder: number;
};

export type ListingRevisionResponse = {
  id: string;
  revisionNo: number;
  title: string;
  description: string;
  rent: number;
  deposit: number;
  area: number;
  addressHidden: boolean;
  amenities: string[];
  photos: ListingPhotoResponse[];
  status: ListingRevisionStatus;
  rejectReason: string | null;
  createdAt: string;
};

export type ListingResponse = {
  id: string;
  tenantId: string;
  roomId: string;
  propertyId: string;
  status: ListingStatus;
  current: ListingRevisionResponse | null;
  pending: ListingRevisionResponse | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
};

export type PlatformListingResponse = {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantAutoApprove: boolean;
  roomId: string;
  roomCode: string;
  propertyId: string;
  propertyName: string;
  status: ListingStatus;
  createdByFullName: string;
  createdByEmail: string;
  current: ListingRevisionResponse | null;
  pending: ListingRevisionResponse | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
};

export type ListingPhotoPayload = {
  url: string;
  isCover: boolean;
};

export type CreateListingPayload = {
  roomId: string;
  title: string;
  description: string;
  rent: number;
  deposit: number;
  area: number;
  addressHidden: boolean;
  amenities: string[];
  photos: ListingPhotoPayload[];
};

export type UpdateListingPayload = Omit<CreateListingPayload, 'roomId'>;

export type MarketplaceListingSummary = {
  id: string;
  roomId: string;
  title: string;
  rent: number;
  deposit: number;
  area: number;
  propertyName: string;
  province: string;
  ward: string;
  address: string | null;
  coverPhotoUrl: string | null;
  amenities: string[];
  publishedAt: string;
  matchesFilter?: boolean;
};

export type MarketplaceListingDetail = MarketplaceListingSummary & {
  description: string;
  addressHidden: boolean;
  photos: string[];
};

export type CreateViewingRequestPayload = {
  name: string;
  phone: string;
  message: string | null;
  desiredAt: string | null;
};

export type ViewingRequestStatus =
  | 'New'
  | 'Contacted'
  | 'Scheduled'
  | 'Completed'
  | 'Closed'
  | 'Cancelled';

export type ViewingRequestResponse = {
  id: string;
  listingId: string;
  listingTitle: string;
  seekerName: string;
  seekerPhone: string;
  message: string | null;
  desiredAt: string | null;
  status: ViewingRequestStatus;
  createdAt: string;
  updatedAt: string;
};

export type NotificationResponse = {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
  readAt: string | null;
};

export type UnreadNotificationCount = {
  count: number;
};

export type PlatformPropertyPerson = {
  userId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
};

export type PlatformPropertyRoom = {
  roomId: string;
  code: string;
  status: RoomStatus;
  rent: number;
  deposit: number;
  area: number;
};

export type PlatformPropertyOverview = {
  propertyId: string;
  tenantId: string;
  tenantName: string;
  tenantStatus: TenantStatus;
  owner: PlatformPropertyPerson | null;
  representatives: PlatformPropertyPerson[];
  name: string;
  address: string;
  province: string;
  ward: string;
  status: PropertyStatus;
  amenities: string[];
  rules: string | null;
  notes: string | null;
  rooms: PlatformPropertyRoom[];
  roomCount: number;
  occupiedRoomCount: number;
  updatedAt: string;
};

export type ConditionReportType = 'CheckIn' | 'CheckOut';
export type ConditionReportStatus = 'Draft' | 'PendingRenter' | 'Disputed' | 'Locked';
export type ConditionLevel = 'Good' | 'Average' | 'Damaged';

export type ConditionReportPhoto = {
  id: string;
  url: string;
  uploadedAt: string;
  uploadedByUserId: string;
};

export type ConditionReportItem = {
  id: string;
  area: string;
  condition: ConditionLevel;
  note: string | null;
  sortOrder: number;
  photos: ConditionReportPhoto[];
};

export type ConditionReportResponse = {
  id: string;
  tenantId: string;
  leaseId: string;
  roomId: string;
  type: ConditionReportType;
  status: ConditionReportStatus;
  note: string | null;
  items: ConditionReportItem[];
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  disputedAt: string | null;
  lockedAt: string | null;
  renterDisputeReason: string | null;
  unconfirmedCheckout: boolean;
  electricityReading: number | null;
  waterReading: number | null;
  addendumNote: string | null;
  addendumPhotoUrls: string[];
  addendumAt: string | null;
  addendumByUserId: string | null;
};

export type ConditionItemPayload = {
  area: string;
  condition: ConditionLevel;
  note: string | null;
  photoUrls: string[];
};

export type AuditLogResponse = {
  id: string;
  eventType: string;
  entityType: string;
  entityId: string | null;
  tenantId: string | null;
  tenantName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorRole: string | null;
  result: string;
  recordedAtUtc: string;
};


export type OccupantRole = 'Representative' | 'CoOccupant' | 'Minor';

export type OccupantResponse = {
  id: string;
  leaseId: string;
  fullName: string;
  dob: string;
  idNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  ward: string | null;
  province: string | null;
  gender: Gender;
  role: OccupantRole;
  guardianNote: string | null;
  hasCccdFront: boolean;
  hasCccdBack: boolean;
  documentStatus: 'Active' | 'Archived';
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateOccupantPayload = {
  fullName: string;
  dob: string;
  idNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  ward?: string | null;
  province?: string | null;
  gender: Gender;
  role: OccupantRole;
  guardianNote?: string | null;
};

export type SubmitInvoicePaymentPayload = {
  proofUrl?: string | null;
  proofAmount?: number | null;
  transferredAt?: string | null;
  transactionCode?: string | null;
  note?: string | null;
};

export type StaffInvitationPayload = {
  fullName: string;
  email: string;
  phoneNumber: string;
  propertyId: string;
};

export type PasswordSetupInfo = {
  fullName: string;
  email: string;
  expiresAt: string;
};

export type StaffInvitationInfo = {
  fullName: string;
  email: string;
  phoneNumber: string;
  propertyId: string;
  roleId: string;
  expiresAt: string;
};

export type AcceptStaffInvitationPayload = {
  token: string;
  password: string;
  address: string;
  gender: Gender;
  dob: string;
  idNumber: string;
};

export type LeasePdfVerification = {
  leaseId: string;
  expectedHash: string;
  actualHash: string;
  hashValid: boolean;
  fileName: string;
};
