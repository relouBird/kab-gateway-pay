export const PERMISSION_CATALOG_VERSION = 4;

export const BUILT_IN_ROLES = [
  "CUSTOMER",
  "GLOBAL_SUPER_ADMIN",
  "OPERATIONS_ADMIN",
  "CONFIGURATION_ADMIN",
] as const;

export type BuiltInRole = (typeof BUILT_IN_ROLES)[number];

export const PERMISSION_CATALOG = [
  "iam.identity.read",
  "iam.identity.create",
  "iam.identity.suspend",
  "iam.identity.disable",
  "iam.identity.unlock",
  "iam.identity.recover",
  "iam.role.assign",
  "iam.role.manage",
  "iam.session.revoke",
  "iam.access-event.read",
  "iam.access-review.read",
  "customer.self.read",
  "customer.self.write",
  "customer.file.read",
  "customer.file.assign",
  "customer.file.comment",
  "customer.file.request-complement",
  "customer.file.validate",
  "customer.file.reject",
  "customer.document.read",
  "customer.activation.manage",
  "customer.account.suspend",
  "customer.account.reactivate",
  "customer.account.close",
  "customer.catalog.read",
  "customer.catalog.manage",
  "customer.catalog.publish",
  "partner.catalog.read",
  "partner.partner.manage",
  "partner.method.manage",
  "partner.catalog.request-publication",
  "partner.catalog.approve-publication",
  "partner.method.suspend",
] as const;

export type Permission = (typeof PERMISSION_CATALOG)[number];

export const SUPER_ADMIN_ONLY_PERMISSIONS: ReadonlySet<Permission> = new Set(
  PERMISSION_CATALOG.filter((permission) => permission.startsWith("iam.")),
);

export const ROLE_PERMISSIONS: Readonly<
  Record<BuiltInRole, readonly Permission[]>
> = {
  CUSTOMER: ["customer.self.read", "customer.self.write"],
  GLOBAL_SUPER_ADMIN: PERMISSION_CATALOG,
  OPERATIONS_ADMIN: [
    "customer.file.read",
    "customer.file.assign",
    "customer.file.comment",
    "customer.file.request-complement",
    "customer.file.validate",
    "customer.file.reject",
    "customer.document.read",
    "customer.activation.manage",
    "customer.account.suspend",
    "customer.account.reactivate",
    "customer.account.close",
    "partner.catalog.read",
    "partner.method.suspend",
  ],
  CONFIGURATION_ADMIN: [
    "customer.catalog.read",
    "customer.catalog.manage",
    "customer.catalog.publish",
    "partner.catalog.read",
    "partner.partner.manage",
    "partner.method.manage",
    "partner.catalog.request-publication",
    "partner.catalog.approve-publication",
    "partner.method.suspend",
  ],
};

export const SUBJECT_TYPES = ["CUSTOMER", "STAFF"] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export const AUTH_EVENT_NAMES = [
  "IdentityRegistered",
  "IdentityContactChanged",
  "IdentityLocaleChanged",
  "IdentityActivated",
  "IdentityInvited",
  "IdentitySuspended",
  "IdentityReactivated",
  "IdentityDisabled",
  "RoleAssigned",
  "RoleRevoked",
  "SessionRevoked",
  "OtpRequested",
  "AccessAuditEvent",
] as const;

export type AuthEventName = (typeof AUTH_EVENT_NAMES)[number];

export interface AuthEventPayloadMap {
  IdentityRegistered: {
    identityId: string;
    subjectType: "CUSTOMER";
    email: string;
    phone: string;
    preferredLocale: "fr" | "en";
  };
  IdentityContactChanged: {
    identityId: string;
    subjectType: "CUSTOMER";
    email?: string;
    phone?: string;
  };
  IdentityLocaleChanged: {
    identityId: string;
    subjectType: "CUSTOMER";
    preferredLocale: "fr" | "en";
  };
  IdentityActivated: {
    eventId: string;
    identityId: string;
    subjectType: SubjectType;
    occurredAt: string;
  };
  IdentityInvited: {
    eventId: string;
    identityId: string;
    invitedBy: string;
    resent?: true;
    occurredAt: string;
  };
  IdentitySuspended: IdentityChangedEventPayload;
  IdentityReactivated: IdentityChangedEventPayload;
  IdentityDisabled: IdentityChangedEventPayload;
  RoleAssigned: {
    eventId: string;
    identityId: string;
    roleCode: string;
    assignedBy: string;
    occurredAt: string;
  };
  RoleRevoked: {
    eventId: string;
    identityId: string;
    roleCode: string;
    revokedBy: string;
    occurredAt: string;
  };
  SessionRevoked: {
    eventId: string;
    identityId: string;
    sessionId?: string;
    exceptSessionId?: string | null;
    reason: string;
    occurredAt: string;
  };
  OtpRequested: {
    eventId: string;
    identityId: string;
    purpose: "CONTACT_VERIFICATION" | "LOGIN" | "PASSWORD_RECOVERY" | "STEP_UP";
    occurredAt: string;
  };
  AccessAuditEvent: {
    eventId: string;
    identityId: string | null;
    eventType: string;
    result: string;
    ipAddress: string | null;
    userAgent: string | null;
    correlationId: string;
    occurredAt: string;
    metadata?: Record<string, unknown>;
  };
}

export type AuthEventEnvelope<K extends AuthEventName = AuthEventName> = {
  [EventName in K]: {
    eventName: EventName;
    schemaVersion: 1;
    payload: AuthEventPayloadMap[EventName];
  };
}[K];

interface IdentityChangedEventPayload {
  eventId: string;
  identityId: string;
  subjectType?: SubjectType;
  changedBy?: string;
  reason?: string;
  occurredAt: string;
}
