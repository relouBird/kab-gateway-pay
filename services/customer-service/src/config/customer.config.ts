import { isAbsolute, parse, relative, resolve } from 'node:path';

export interface CustomerConfig {
  nodeEnv: 'development' | 'test' | 'production';
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  databaseUrl: string;
  port: number;
  eventHmacSecret: Buffer;
  partnerCatalogHmacSecret?: Buffer;
  partnerCatalogSnapshotUrl?: string;
  jwtVerificationSecrets: readonly string[];
  authIssuer: string;
  authAudience: string;
  maxReapplications: number;
  documentStorageDirectory: string;
  syntheticDocumentUploadsEnabled: boolean;
  piiEncryptionKey: Buffer;
  piiHashKey: Buffer;
  eventSignatureToleranceSeconds: number;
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
  const key = Buffer.from(value, 'base64url');
  if (key.length !== 32 || key.toString('base64url') !== value) {
    throw new Error(`${name} must be a base64url-encoded 32-byte key.`);
  }
  return key;
}

function readOptionalKey(
  env: NodeJS.ProcessEnv,
  name: string,
): Buffer | undefined {
  const value = env[name]?.trim();
  return value ? readKey(env, name) : undefined;
}

function readPartnerCatalogSnapshotUrl(
  env: NodeJS.ProcessEnv,
  nodeEnv: CustomerConfig['nodeEnv'],
): string | undefined {
  const raw = env.PARTNER_CATALOG_SNAPSHOT_URL?.trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      'PARTNER_CATALOG_SNAPSHOT_URL must be a valid URL ending in "/internal/catalog/snapshot".',
    );
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !url.pathname.endsWith('/internal/catalog/snapshot') ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (nodeEnv === 'production' && url.protocol !== 'https:')
  ) {
    throw new Error(
      'PARTNER_CATALOG_SNAPSHOT_URL must be a credential-free URL ending in "/internal/catalog/snapshot" (HTTPS in production).',
    );
  }
  return url.toString();
}

function readDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error('DATABASE_URL is required.');
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.pathname ||
    url.pathname === '/' ||
    (url.searchParams.has('schema') &&
      !/^[A-Za-z_][A-Za-z0-9_]*$/.test(url.searchParams.get('schema') ?? ''))
  ) {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL.');
  }
  return value;
}

function readDocumentStorageDirectory(env: NodeJS.ProcessEnv): string {
  const configured = env.CUSTOMER_DOCUMENT_STORAGE_DIR?.trim();
  if (!configured || !isAbsolute(configured)) {
    throw new Error('CUSTOMER_DOCUMENT_STORAGE_DIR must be an absolute path.');
  }
  const directory = resolve(configured);
  if (directory === parse(directory).root) {
    throw new Error(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must not point to a filesystem root.',
    );
  }
  const relativePath = relative(process.cwd(), directory);
  const pathSegments = relativePath
    .split(/[\\/]+/)
    .map((part) => part.toLowerCase());
  if (
    pathSegments.some((part) =>
      ['public', 'static', 'wwwroot', 'dist', 'build'].includes(part),
    )
  ) {
    throw new Error(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must not be inside a webroot or generated build directory.',
    );
  }
  return directory;
}

function readOptionalBoolean(
  env: NodeJS.ProcessEnv,
  name: string,
  defaultValue: boolean,
): boolean {
  const value = env[name];
  if (value === undefined || value === '') {
    return defaultValue;
  }
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  throw new Error(`${name} must be "true" or "false".`);
}

function readJwtSecrets(env: NodeJS.ProcessEnv): string[] {
  const active = env.JWT_SIGNING_SECRET?.trim();
  if (
    !active ||
    active !== env.JWT_SIGNING_SECRET ||
    !/^[A-Za-z0-9_-]{64,}$/.test(active)
  ) {
    throw new Error(
      'JWT_SIGNING_SECRET must match auth-service and be a base64url secret of at least 64 characters.',
    );
  }
  const rawPrevious = env.JWT_SIGNING_PREVIOUS_SECRETS_JSON?.trim();
  let previous: unknown;
  try {
    previous = rawPrevious ? JSON.parse(rawPrevious) : [];
  } catch {
    throw new Error('JWT_SIGNING_PREVIOUS_SECRETS_JSON must be a JSON array.');
  }
  if (
    !Array.isArray(previous) ||
    !previous.every(
      (secret) =>
        typeof secret === 'string' &&
        /^[A-Za-z0-9_-]{64,}$/.test(secret) &&
        secret === secret.trim() &&
        secret !== active,
    ) ||
    new Set(previous).size !== previous.length
  ) {
    throw new Error(
      'JWT_SIGNING_PREVIOUS_SECRETS_JSON must contain distinct previous base64url secrets.',
    );
  }
  return [active, ...previous];
}

export function readCustomerConfig(env: NodeJS.ProcessEnv): CustomerConfig {
  const nodeEnv = env.NODE_ENV;
  if (
    nodeEnv !== 'development' &&
    nodeEnv !== 'test' &&
    nodeEnv !== 'production'
  ) {
    throw new Error('NODE_ENV must be development, test, or production.');
  }
  const logLevel = env.LOG_LEVEL;
  if (
    logLevel !== 'debug' &&
    logLevel !== 'info' &&
    logLevel !== 'warn' &&
    logLevel !== 'error'
  ) {
    throw new Error('LOG_LEVEL must be debug, info, warn, or error.');
  }
  const port = readInteger(env, 'PORT', 1, 65535);
  const eventSignatureToleranceSeconds = readInteger(
    env,
    'EVENT_SIGNATURE_TOLERANCE_SECONDS',
    1,
    300,
  );
  const piiEncryptionKey = readKey(env, 'CUSTOMER_PII_ENCRYPTION_KEY');
  const piiHashKey = readKey(env, 'CUSTOMER_PII_HASH_KEY');
  const eventHmacSecret = readKey(env, 'EVENT_HMAC_SECRET');
  const partnerCatalogHmacSecret = readOptionalKey(
    env,
    'PARTNER_CATALOG_HMAC_SECRET',
  );
  const partnerCatalogSnapshotUrl = readPartnerCatalogSnapshotUrl(env, nodeEnv);
  if (
    Boolean(partnerCatalogHmacSecret) !== Boolean(partnerCatalogSnapshotUrl)
  ) {
    throw new Error(
      'PARTNER_CATALOG_HMAC_SECRET and PARTNER_CATALOG_SNAPSHOT_URL must be configured together.',
    );
  }
  const authIssuer = env.AUTH_ISSUER?.trim();
  const authAudience = env.AUTH_AUDIENCE?.trim();
  if (!authIssuer || !authAudience) {
    throw new Error('AUTH_ISSUER and AUTH_AUDIENCE are required.');
  }
  const maxReapplications =
    env.CUSTOMER_MAX_REAPPLICATIONS === undefined
      ? 3
      : readInteger(env, 'CUSTOMER_MAX_REAPPLICATIONS', 1, 10);
  const documentStorageDirectory = readDocumentStorageDirectory(env);
  const syntheticDocumentUploadsEnabled = readOptionalBoolean(
    env,
    'CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED',
    false,
  );
  if (
    piiEncryptionKey.equals(piiHashKey) ||
    piiEncryptionKey.equals(eventHmacSecret) ||
    piiHashKey.equals(eventHmacSecret)
  ) {
    throw new Error(
      'Event signing, PII encryption, and PII hashing keys must be different.',
    );
  }
  if (
    partnerCatalogHmacSecret &&
    (partnerCatalogHmacSecret.equals(eventHmacSecret) ||
      partnerCatalogHmacSecret.equals(piiEncryptionKey) ||
      partnerCatalogHmacSecret.equals(piiHashKey))
  ) {
    throw new Error(
      'Partner catalog signing, event signing, PII encryption, and PII hashing keys must be different.',
    );
  }
  return {
    nodeEnv,
    logLevel,
    databaseUrl: readDatabaseUrl(env.DATABASE_URL),
    port,
    eventHmacSecret,
    partnerCatalogHmacSecret,
    partnerCatalogSnapshotUrl,
    jwtVerificationSecrets: readJwtSecrets(env),
    authIssuer,
    authAudience,
    maxReapplications,
    documentStorageDirectory,
    syntheticDocumentUploadsEnabled,
    piiEncryptionKey,
    piiHashKey,
    eventSignatureToleranceSeconds,
  };
}

export const CUSTOMER_CONFIG = Symbol('CUSTOMER_CONFIG');
