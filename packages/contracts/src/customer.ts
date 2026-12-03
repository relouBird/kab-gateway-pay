import * as yup from "yup";

export const CUSTOMER_FILE_STATUSES = [
  "BROUILLON",
  "SOUMIS",
  "A_VERIFIER",
  "INCOMPLET",
  "VALIDE",
  "REJETE",
  "SUSPENDU",
  "CLOTURE",
] as const;

export type CustomerFileStatus = (typeof CUSTOMER_FILE_STATUSES)[number];
export const CUSTOMER_ACTIVATION_STATUSES = [
  "EN_COURS",
  "ACTIVE",
  "REFUSEE",
  "SUSPENDUE",
] as const;
export type CustomerActivationStatus =
  (typeof CUSTOMER_ACTIVATION_STATUSES)[number];

export const CUSTOMER_ACTIVATION_EVENT_NAMES = [
  "ActivationReviewStarted",
  "ActivationGranted",
  "ActivationRejected",
  "ActivationSuspended",
] as const;
export type CustomerActivationEventName =
  (typeof CUSTOMER_ACTIVATION_EVENT_NAMES)[number];

export interface CustomerActivationDomainEvent {
  eventId: string;
  type: CustomerActivationEventName;
  version: 1;
  occurredAt: string;
  producer: "customer-service";
  aggregateType: "Customer";
  aggregateId: string;
  sequence: number;
  correlationId: string;
  payload: {
    customerId: string;
    activationId: string;
    partnerCode: string;
    methodCode: string;
    status: CustomerActivationStatus;
    activationVersion: number;
  };
}

export interface CustomerActivationProgress {
  globalStatus: string;
  activeMethods: number;
  configuredMethods: number;
  progressPercent: number;
}

export interface CustomerMethodActivation {
  id: string;
  partnerCode: string;
  partnerNameFr: string | null;
  partnerNameEn: string | null;
  partnerStatus: string | null;
  methodCode: string;
  methodNameFr: string | null;
  methodNameEn: string | null;
  methodStatus: string | null;
  countryCodes: string[];
  currencyCodes: string[];
  environments: string[];
  imageId: string | null;
  imageUrl: string | null;
  status: CustomerActivationStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerActivationResponse {
  progress: CustomerActivationProgress;
  items: CustomerMethodActivation[];
}
export type CustomerFieldType =
  | "TEXT"
  | "DATE"
  | "COUNTRY"
  | "SINGLE_SELECT"
  | "MULTI_SELECT"
  | "BOOLEAN"
  | "FILE";

export interface CustomerTranslation {
  fr: string;
  en: string;
}

export interface CustomerCatalogOption {
  code: string;
  label: CustomerTranslation;
}

export interface CustomerFormField {
  code: string;
  type: CustomerFieldType;
  label: CustomerTranslation;
  required: boolean;
  archived: boolean;
  options?: CustomerCatalogOption[];
  validation?: { minLength?: number; maxLength?: number };
}

export interface CustomerDocumentRequirement {
  code: string;
  label: CustomerTranslation;
  required: boolean;
  allowedMimeTypes: Array<"application/pdf" | "image/jpeg" | "image/png">;
}

export interface CustomerRejectionReason {
  code: string;
  label: CustomerTranslation;
  help: CustomerTranslation;
  detailRequired: boolean;
}

export interface CustomerCatalogVersion {
  id: string;
  version: number;
  status: "DRAFT" | "PUBLISHED";
  formFields: CustomerFormField[];
  documentRequirements: CustomerDocumentRequirement[];
  rejectionReasons: CustomerRejectionReason[];
  createdAt?: string;
  publishedAt?: string | null;
}

export interface CustomerCatalogDraftInput {
  formFields: unknown[];
  documentRequirements: unknown[];
  rejectionReasons: unknown[];
}

export interface CustomerDocumentVersion {
  version: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface CustomerDocument {
  id: string;
  requirementCode: string;
  currentVersion: number;
  deletedAt: string | null;
  versions: CustomerDocumentVersion[];
}

export interface CustomerFileSummary {
  id: string;
  status: CustomerFileStatus;
  version: number;
  profileVersion: number;
  catalogVersionId: string | null;
  assignedTo: string | null;
  previousFileId: string | null;
  rejectionReasonCode: string | null;
  rejectionDetail: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}

export interface CustomerContact {
  email: string;
  phone: string | null;
}

export interface CustomerSelfResponse {
  status?: "EN_PREPARATION";
  customerId?: string;
  contact?: CustomerContact;
  preferredLocale?: "fr" | "en";
  globalStatus?: string;
  activationProgress?: CustomerActivationProgress;
  file?: CustomerFileSummary;
}

export interface CustomerFileResponse extends CustomerFileSummary {
  profile: Record<string, unknown>;
  missingItems: string[];
  documents: CustomerDocument[];
  catalog: {
    version: number;
    formFields: CustomerFormField[];
    documentRequirements: CustomerDocumentRequirement[];
    rejectionReasons: CustomerRejectionReason[];
  } | null;
  customer?: {
    contact: CustomerContact;
    preferredLocale: "fr" | "en";
    customerId?: string;
    identityId?: string;
    globalStatus?: string;
  };
}

export type EnsureCustomerFileResponse =
  CustomerFileResponse | { status: "EN_PREPARATION" | "REPAIR_REQUIRED" };

export interface CustomerTimelineEvent {
  eventType: string;
  message: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface StaffCustomerFileSummary extends CustomerFileSummary {
  profile: Record<string, unknown>;
  customer: {
    customerId: string;
    identityId: string;
    contact: CustomerContact;
    preferredLocale: "fr" | "en";
    globalStatus: string;
    activationProgress: CustomerActivationProgress;
  };
}

export interface StaffCustomerFileResponse extends StaffCustomerFileSummary {
  comments: Array<{
    id: string;
    authorId: string;
    body: string;
    createdAt: string;
  }>;
  complementRequests: Array<{
    id: string;
    requestedItems: string[];
    message: string;
    createdAt: string;
  }>;
  timeline: CustomerTimelineEvent[];
  documents: CustomerDocument[];
}

export interface CustomerFileListResponse {
  items: StaffCustomerFileSummary[];
  nextCursor: string | null;
}

export interface CustomerCatalogVersionSummary {
  id: string;
  version: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
  publishedAt: string | null;
}

export const customerProfileUpdateSchema = yup.object({
  expectedVersion: yup.number().integer().min(0).required(),
  values: yup.object().required(),
});

export const customerActivationCreateSchema = yup
  .object({
    partnerCode: yup
      .string()
      .trim()
      .matches(/^[A-Z0-9][A-Z0-9_-]{1,63}$/)
      .required(),
    methodCode: yup
      .string()
      .trim()
      .matches(/^[A-Z0-9][A-Z0-9_-]{1,63}$/)
      .required(),
  })
  .noUnknown()
  .required();

export const customerActivationStatusUpdateSchema = yup
  .object({
    status: yup
      .mixed<CustomerActivationStatus>()
      .oneOf(CUSTOMER_ACTIVATION_STATUSES)
      .required(),
    expectedVersion: yup.number().integer().min(1).required(),
  })
  .noUnknown()
  .required();

export const customerCommentSchema = yup.object({
  body: yup.string().trim().min(1).max(4000).required(),
});

export const customerComplementSchema = yup.object({
  items: yup.array(yup.string().required()).min(1).max(50).required(),
  message: yup.string().trim().min(1).max(4000).required(),
});

export const customerRejectionSchema = yup.object({
  reasonCode: yup.string().required(),
  detail: yup.string().max(2000),
});

export const customerCatalogDraftSchema = yup.object({
  formFields: yup.array().required(),
  documentRequirements: yup.array().required(),
  rejectionReasons: yup.array().required(),
});

export type CustomerProfileUpdate = yup.InferType<
  typeof customerProfileUpdateSchema
>;
export type CustomerCommentRequest = yup.InferType<
  typeof customerCommentSchema
>;
export type CustomerComplementRequest = yup.InferType<
  typeof customerComplementSchema
>;
export type CustomerRejectionRequest = yup.InferType<
  typeof customerRejectionSchema
>;
