import { isAbsolute } from "node:path";

export interface PartnerConfig {
  nodeEnv: "development" | "test" | "production";
  logLevel: "debug" | "info" | "warn" | "error";
  databaseUrl: string;
  port: number;
  eventHmacSecret: Buffer;
  eventSignatureToleranceSeconds: number;
  jwtVerificationSecrets: readonly string[];
  authIssuer: string;
  authAudience: string;
  contactEncryptionKey: Buffer;
  mediaStorageDirectory: string;
  eventDeliveryUrl: string | null;
  publicationRequestTtlSeconds: number;
}

function readInteger(
  env: NodeJS.ProcessEnv,
  name: string,
  minimum: number,
  maximum: number,
): number {
  const raw = env[name];
  if (!raw || !/^\d+$/.test(raw)) {
    throw new Error(`${name} must be an integer.`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${name} must be between ${minimum} and ${maximum}.`);
  }
  return value;
}

function readKey(env: NodeJS.ProcessEnv, name: string): Buffer {
  const value = env[name]?.trim();
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) {
    throw new Error(`${name} must be a base64url-encoded 32-byte key.`);
  }
  const key = Buffer.from(value, "base64url");
  if (key.length !== 32 || key.toString("base64url") !== value) {
    throw new Error(`${name} must be a base64url-encoded 32-byte key.`);
  }
  return key;
}

function readDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error("DATABASE_URL is required.");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.pathname ||
    url.pathname === "/" ||
    (url.searchParams.has("schema") &&
      !/^[A-Za-z_][A-Za-z0-9_]*$/.test(url.searchParams.get("schema") ?? ""))
  ) {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }
  return value;
}

function readJwtSecrets(env: NodeJS.ProcessEnv): string[] {
  const active = env.JWT_SIGNING_SECRET?.trim();
  if (
    !active ||
    active !== env.JWT_SIGNING_SECRET ||
    !/^[A-Za-z0-9_-]{64,}$/.test(active)
  ) {
    throw new Error(
      "JWT_SIGNING_SECRET must match auth-service and be a base64url secret of at least 64 characters.",
    );
  }
  const rawPrevious = env.JWT_SIGNING_PREVIOUS_SECRETS_JSON?.trim();
  let previous: unknown;
  try {
    previous = rawPrevious ? JSON.parse(rawPrevious) : [];
  } catch {
    throw new Error("JWT_SIGNING_PREVIOUS_SECRETS_JSON must be a JSON array.");
  }
  if (
    !Array.isArray(previous) ||
    !previous.every(
      (secret) =>
        typeof secret === "string" &&
        /^[A-Za-z0-9_-]{64,}$/.test(secret) &&
        secret === secret.trim() &&
        secret !== active,
    ) ||
    new Set(previous).size !== previous.length
  ) {
    throw new Error(
      "JWT_SIGNING_PREVIOUS_SECRETS_JSON must contain distinct previous base64url secrets.",
    );
  }
  return [active, ...previous];
}

export function readPartnerConfig(env: NodeJS.ProcessEnv): PartnerConfig {
  const nodeEnv = env.NODE_ENV;
  if (
    nodeEnv !== "development" &&
    nodeEnv !== "test" &&
    nodeEnv !== "production"
  ) {
    throw new Error("NODE_ENV must be development, test, or production.");
  }
  const logLevel = env.LOG_LEVEL;
  if (
    logLevel !== "debug" &&
    logLevel !== "info" &&
    logLevel !== "warn" &&
    logLevel !== "error"
  ) {
    throw new Error("LOG_LEVEL must be debug, info, warn, or error.");
  }
  const databaseUrl = readDatabaseUrl(env.DATABASE_URL);
  const port = readInteger(env, "PORT", 1, 65535);
  const eventSignatureToleranceSeconds = readInteger(
    env,
    "EVENT_SIGNATURE_TOLERANCE_SECONDS",
    1,
    300,
  );
  const publicationRequestTtlSeconds = readInteger(
    env,
    "PUBLICATION_REQUEST_TTL_SECONDS",
    1,
    2_147_483_647,
  );
  const eventHmacSecret = readKey(env, "EVENT_HMAC_SECRET");
  const contactEncryptionKey = readKey(env, "PARTNER_CONTACT_ENCRYPTION_KEY");
  const mediaStorageDirectory = env.PARTNER_MEDIA_STORAGE_DIR?.trim();
  if (!mediaStorageDirectory || !isAbsolute(mediaStorageDirectory)) {
    throw new Error("PARTNER_MEDIA_STORAGE_DIR must be an absolute path.");
  }
  if (eventHmacSecret.equals(contactEncryptionKey)) {
    throw new Error(
      "Event signing and contact encryption keys must be different.",
    );
  }
  const authIssuer = env.AUTH_ISSUER?.trim();
  const authAudience = env.AUTH_AUDIENCE?.trim();
  if (!authIssuer || !authAudience) {
    throw new Error("AUTH_ISSUER and AUTH_AUDIENCE are required.");
  }
  const eventDeliveryUrl = env.PARTNER_EVENT_DELIVERY_URL?.trim() || null;
  if (eventDeliveryUrl) {
    let deliveryUrl: URL;
    try {
      deliveryUrl = new URL(eventDeliveryUrl);
    } catch {
      throw new Error("PARTNER_EVENT_DELIVERY_URL must be a valid URL.");
    }
    if (
      !["http:", "https:"].includes(deliveryUrl.protocol) ||
      deliveryUrl.username ||
      deliveryUrl.password ||
      deliveryUrl.hash
    ) {
      throw new Error("PARTNER_EVENT_DELIVERY_URL must be an HTTP(S) URL.");
    }
  }
  return {
    nodeEnv,
    logLevel,
    databaseUrl,
    port,
    eventHmacSecret,
    eventSignatureToleranceSeconds,
    jwtVerificationSecrets: readJwtSecrets(env),
    authIssuer,
    authAudience,
    contactEncryptionKey,
    mediaStorageDirectory,
    eventDeliveryUrl,
    publicationRequestTtlSeconds,
  };
}

export const PARTNER_CONFIG = Symbol("PARTNER_CONFIG");
