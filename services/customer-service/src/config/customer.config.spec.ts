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
});
