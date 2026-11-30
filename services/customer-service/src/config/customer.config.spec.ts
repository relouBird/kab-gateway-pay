import { readCustomerConfig } from './customer.config';

const key = Buffer.alloc(32, 7).toString('base64url');
const eventKey = Buffer.alloc(32, 6).toString('base64url');

function validEnvironment(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
    DATABASE_URL: 'postgresql://localhost:5432/kgpay_customer?schema=customer',
    PORT: '3001',
    CORS_ORIGINS: '',
    JWT_SIGNING_SECRET: 'A'.repeat(64),
    JWT_SIGNING_PREVIOUS_SECRETS_JSON: '',
    AUTH_ISSUER: 'https://auth.example.test',
    AUTH_AUDIENCE: 'kgpay-services',
    CUSTOMER_MAX_REAPPLICATIONS: '3',
    CUSTOMER_DOCUMENT_STORAGE_DIR: 'C:\\kgpay-private\\customer-documents',
    CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED: 'false',
    EVENT_HMAC_SECRET: eventKey,
    CUSTOMER_PII_ENCRYPTION_KEY: key,
    CUSTOMER_PII_HASH_KEY: Buffer.alloc(32, 8).toString('base64url'),
    EVENT_SIGNATURE_TOLERANCE_SECONDS: '300',
  };
}

describe('readCustomerConfig', () => {
  it('accepts PostgreSQL and separate 32-byte keys', () => {
    const config = readCustomerConfig(validEnvironment());

    expect(config.port).toBe(3001);
    expect(config.corsOrigins).toEqual([]);
    expect(config.eventSignatureToleranceSeconds).toBe(300);
    expect(config.eventHmacSecret).toHaveLength(32);
    expect(config.piiEncryptionKey).toHaveLength(32);
    expect(config.piiHashKey).toHaveLength(32);
  });

  it.each([
    ['PORT', '0'],
    ['PORT', '65536'],
    ['CORS_ORIGINS', '*'],
    ['CORS_ORIGINS', 'http://localhost:5173/customer'],
    ['EVENT_SIGNATURE_TOLERANCE_SECONDS', '301'],
    ['DATABASE_URL', 'https://db.example.test/customer'],
    ['EVENT_HMAC_SECRET', 'not-a-key'],
    ['JWT_SIGNING_SECRET', 'short'],
    ['JWT_SIGNING_PREVIOUS_SECRETS_JSON', '{}'],
    ['CUSTOMER_PII_ENCRYPTION_KEY', key.slice(1)],
    ['CUSTOMER_PII_HASH_KEY', key],
  ])('rejects invalid %s configuration', (name, value) => {
    const env = validEnvironment();
    env[name] = value;

    expect(() => readCustomerConfig(env)).toThrow();
  });

  it('accepts only exact configured origins for development CORS', () => {
    const env = validEnvironment();
    env.CORS_ORIGINS = 'http://localhost:5173,https://portal.example.test';

    expect(readCustomerConfig(env).corsOrigins).toEqual([
      'http://localhost:5173',
      'https://portal.example.test',
    ]);
  });

  it('rejects insecure origins in production', () => {
    const env = validEnvironment();
    env.NODE_ENV = 'production';
    env.SMTP_HOST = 'smtp.example.test';
    env.SMTP_FROM = 'no-reply@example.test';
    env.CORS_ORIGINS = 'http://localhost:5173';

    expect(() => readCustomerConfig(env)).toThrow(
      'CORS_ORIGINS contains an unsafe origin.',
    );
  });

  it('rejects identical PII encryption and search keys', () => {
    const env = validEnvironment();
    env.CUSTOMER_PII_HASH_KEY = key;

    expect(() => readCustomerConfig(env)).toThrow(
      'Event signing, PII encryption, and PII hashing keys must be different.',
    );
  });

  it('rejects unrecognized runtime environment settings', () => {
    const env = validEnvironment();
    env.LOG_LEVEL = 'trace';

    expect(() => readCustomerConfig(env)).toThrow(
      'LOG_LEVEL must be debug, info, warn, or error.',
    );
  });

  it('rejects a reapplication limit outside the supported bounds', () => {
    const env = validEnvironment();
    env.CUSTOMER_MAX_REAPPLICATIONS = '11';

    expect(() => readCustomerConfig(env)).toThrow(
      'CUSTOMER_MAX_REAPPLICATIONS must be between 1 and 10.',
    );
  });

  it('uses the local Maildev defaults and rejects partial SMTP credentials', () => {
    const env = validEnvironment();
    expect(readCustomerConfig(env)).toMatchObject({
      smtpHost: '127.0.0.1',
      smtpPort: 1025,
      smtpFrom: 'no-reply@kgpay.local',
    });

    env.SMTP_USER = 'kgpay';
    expect(() => readCustomerConfig(env)).toThrow(
      'SMTP_USER and SMTP_PASSWORD must be configured together.',
    );
  });

  it('requires an explicit secure SMTP transport in production', () => {
    const env = validEnvironment();
    env.NODE_ENV = 'production';
    env.SMTP_HOST = 'smtp.example.test';
    env.SMTP_FROM = 'no-reply@example.test';
    env.SMTP_SECURE = 'false';
    env.SMTP_REQUIRE_TLS = 'false';

    expect(() => readCustomerConfig(env)).toThrow(
      'Production SMTP must use implicit TLS or require STARTTLS.',
    );
  });

  it('rejects document storage inside a webroot or build directory', () => {
    const env = validEnvironment();
    env.CUSTOMER_DOCUMENT_STORAGE_DIR = 'C:\\app\\public\\documents';

    expect(() => readCustomerConfig(env)).toThrow(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must not be inside a webroot or generated build directory.',
    );
  });

  it('accepts distinct previous JWT verification secrets for key rotation overlap', () => {
    const env = validEnvironment();
    env.JWT_SIGNING_PREVIOUS_SECRETS_JSON = JSON.stringify(['B'.repeat(64)]);

    expect(readCustomerConfig(env).jwtVerificationSecrets).toEqual([
      'A'.repeat(64),
      'B'.repeat(64),
    ]);
  });
});
