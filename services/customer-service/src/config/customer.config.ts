export interface CustomerConfig {
  nodeEnv: 'development' | 'test' | 'production';
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  databaseUrl: string;
  port: number;
  corsOrigins: readonly string[];
  eventHmacSecret: Buffer;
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

function readCorsOrigins(env: NodeJS.ProcessEnv): string[] {
  return (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      let parsed: URL;
      try {
        parsed = new URL(origin);
      } catch {
        throw new Error('CORS_ORIGINS must contain valid origin URLs.');
      }
      if (
        !['http:', 'https:'].includes(parsed.protocol) ||
        parsed.origin !== origin ||
        (env.NODE_ENV === 'production' && parsed.protocol !== 'https:')
      ) {
        throw new Error('CORS_ORIGINS contains an unsafe origin.');
      }
      return parsed.origin;
    });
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
  if (
    piiEncryptionKey.equals(piiHashKey) ||
    piiEncryptionKey.equals(eventHmacSecret) ||
    piiHashKey.equals(eventHmacSecret)
  ) {
    throw new Error(
      'Event signing, PII encryption, and PII hashing keys must be different.',
    );
  }
  return {
    nodeEnv,
    logLevel,
    databaseUrl: readDatabaseUrl(env.DATABASE_URL),
    port,
    corsOrigins: readCorsOrigins(env),
    eventHmacSecret,
    piiEncryptionKey,
    piiHashKey,
    eventSignatureToleranceSeconds,
  };
}

export const CUSTOMER_CONFIG = Symbol('CUSTOMER_CONFIG');
