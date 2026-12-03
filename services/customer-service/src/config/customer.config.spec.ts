import { readCustomerConfig } from './customer.config';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';

const key = Buffer.alloc(32, 7).toString('base64url');
const eventKey = Buffer.alloc(32, 6).toString('base64url');

function validEnvironment(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
    DATABASE_URL: 'postgresql://localhost:5432/kgpay_customer?schema=customer',
    PORT: '3001',
    JWT_SIGNING_SECRET: 'A'.repeat(64),
    JWT_SIGNING_PREVIOUS_SECRETS_JSON: '',
    AUTH_ISSUER: 'https://auth.example.test',
    AUTH_AUDIENCE: 'kgpay-services',
    CUSTOMER_MAX_REAPPLICATIONS: '3',
    CUSTOMER_DOCUMENT_STORAGE_DIR: join(
      tmpdir(),
      'kgpay-private',
      'customer-documents',
    ),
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
    expect(config.eventSignatureToleranceSeconds).toBe(300);
    expect(config.eventHmacSecret).toHaveLength(32);
    expect(config.piiEncryptionKey).toHaveLength(32);
    expect(config.piiHashKey).toHaveLength(32);
  });

  it.each([
    ['PORT', '0'],
    ['PORT', '65536'],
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

  it('rejects document storage inside a webroot or build directory', () => {
    const env = validEnvironment();
    env.CUSTOMER_DOCUMENT_STORAGE_DIR = join(
      process.cwd(),
      'public',
      'documents',
    );

    expect(() => readCustomerConfig(env)).toThrow(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must not be inside a webroot or generated build directory.',
    );
  });

  it('requires an absolute non-root document storage path', () => {
    const env = validEnvironment();
    env.CUSTOMER_DOCUMENT_STORAGE_DIR = 'customer-documents';
    expect(() => readCustomerConfig(env)).toThrow(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must be an absolute path.',
    );

    env.CUSTOMER_DOCUMENT_STORAGE_DIR = parse(tmpdir()).root;
    expect(() => readCustomerConfig(env)).toThrow(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must not point to a filesystem root.',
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
