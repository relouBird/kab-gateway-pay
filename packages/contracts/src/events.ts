import * as yup from "yup";

const uuidSchema = yup
  .string()
  .matches(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  )
  .required();
const localeSchema = yup.mixed<"fr" | "en">().oneOf(["fr", "en"]).required();

const envelopeFields = {
  eventId: uuidSchema,
  version: yup.number().integer().oneOf([1]).required(),
  occurredAt: yup.string().datetime().required(),
  producer: yup.mixed<"auth-service">().oneOf(["auth-service"]).required(),
  aggregateType: yup.mixed<"Identity">().oneOf(["Identity"]).required(),
  aggregateId: uuidSchema,
  sequence: yup.number().integer().min(1).required(),
  correlationId: yup.string().trim().min(1).max(128).required(),
};

const identityRegisteredPayloadSchema = yup
  .object({
    identityId: uuidSchema,
    subjectType: yup.mixed<"CUSTOMER">().oneOf(["CUSTOMER"]).required(),
    email: yup.string().email().max(254).required(),
    phone: yup
      .string()
      .min(3)
      .max(32)
      .matches(/^\+?[0-9 ()./-]+$/)
      .required(),
    preferredLocale: localeSchema,
  })
  .noUnknown()
  .required();

const identityContactChangedPayloadSchema = yup
  .object({
    identityId: uuidSchema,
    subjectType: yup.mixed<"CUSTOMER">().oneOf(["CUSTOMER"]).required(),
    email: yup.string().email().max(254).optional(),
    phone: yup
      .string()
      .min(3)
      .max(32)
      .matches(/^\+?[0-9 ()./-]+$/)
      .optional(),
  })
  .test(
    "contact-present",
    "At least one changed contact is required.",
    (value) => Boolean(value?.email || value?.phone),
  )
  .noUnknown()
  .required();

const identityLocaleChangedPayloadSchema = yup
  .object({
    identityId: uuidSchema,
    subjectType: yup.mixed<"CUSTOMER">().oneOf(["CUSTOMER"]).required(),
    preferredLocale: localeSchema,
  })
  .noUnknown()
  .required();

const identityDisabledPayloadSchema = yup
  .object({
    identityId: uuidSchema,
    subjectType: yup
      .mixed<"CUSTOMER" | "STAFF">()
      .oneOf(["CUSTOMER", "STAFF"])
      .required(),
    changedBy: uuidSchema.optional(),
    reason: yup.string().max(256).optional(),
    occurredAt: yup.string().datetime().required(),
  })
  .noUnknown()
  .required();

export const identityRegisteredEventSchema = yup
  .object({
    ...envelopeFields,
    type: yup
      .mixed<"IdentityRegistered">()
      .oneOf(["IdentityRegistered"])
      .required(),
    payload: identityRegisteredPayloadSchema,
  })
  .noUnknown()
  .required();

export const identityContactChangedEventSchema = yup
  .object({
    ...envelopeFields,
    type: yup
      .mixed<"IdentityContactChanged">()
      .oneOf(["IdentityContactChanged"])
      .required(),
    payload: identityContactChangedPayloadSchema,
  })
  .noUnknown()
  .required();

export const identityLocaleChangedEventSchema = yup
  .object({
    ...envelopeFields,
    type: yup
      .mixed<"IdentityLocaleChanged">()
      .oneOf(["IdentityLocaleChanged"])
      .required(),
    payload: identityLocaleChangedPayloadSchema,
  })
  .noUnknown()
  .required();

export const identityDisabledEventSchema = yup
  .object({
    ...envelopeFields,
    type: yup
      .mixed<"IdentityDisabled">()
      .oneOf(["IdentityDisabled"])
      .required(),
    payload: identityDisabledPayloadSchema,
  })
  .noUnknown()
  .required();

export type IdentityRegisteredEvent = yup.InferType<
  typeof identityRegisteredEventSchema
>;
export type IdentityContactChangedEvent = yup.InferType<
  typeof identityContactChangedEventSchema
>;
export type IdentityLocaleChangedEvent = yup.InferType<
  typeof identityLocaleChangedEventSchema
>;
export type IdentityDisabledEvent = yup.InferType<
  typeof identityDisabledEventSchema
>;
export type IdentityEvent =
  | IdentityRegisteredEvent
  | IdentityContactChangedEvent
  | IdentityLocaleChangedEvent
  | IdentityDisabledEvent;

export const EVENT_CONSUMERS = {
  IdentityRegistered: ["customer-service"],
  IdentityContactChanged: ["customer-service"],
  IdentityLocaleChanged: ["customer-service"],
  IdentityDisabled: ["customer-service"],
} as const;

export class IdentityEventValidationError extends Error {
  constructor() {
    super("Invalid identity event.");
    this.name = "IdentityEventValidationError";
  }
}

export function parseIdentityEvent(value: unknown): IdentityEvent {
  if (!value || typeof value !== "object" || !("type" in value)) {
    throw new IdentityEventValidationError();
  }

  try {
    switch (value.type) {
      case "IdentityRegistered":
        return identityRegisteredEventSchema.validateSync(value, {
          abortEarly: false,
          strict: true,
        });
      case "IdentityContactChanged":
        return identityContactChangedEventSchema.validateSync(value, {
          abortEarly: false,
          strict: true,
        });
      case "IdentityLocaleChanged":
        return identityLocaleChangedEventSchema.validateSync(value, {
          abortEarly: false,
          strict: true,
        });
      case "IdentityDisabled":
        return identityDisabledEventSchema.validateSync(value, {
          abortEarly: false,
          strict: true,
        });
      default:
        throw new IdentityEventValidationError();
    }
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      throw new IdentityEventValidationError();
    }
    throw error;
  }
}
