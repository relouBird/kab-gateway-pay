const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { test } = require('node:test');
const {
  createCorsOptions,
  loadWorkspaceEnvironment,
  readCorsOrigins,
  readSmtpConfig,
  resolveWorkspaceEnvironmentFile,
} = require('../dist');

test('resolves generated workspace environments from module or cwd ancestors', () => {
  const root = mkdtempSync(join(tmpdir(), 'kgpay-runtime-env-'));
  const generated = join(root, '.generated', 'env', 'customer-service.env');
  mkdirSync(join(root, '.generated', 'env'), { recursive: true });
  writeFileSync(generated, 'NODE_ENV=test\n');

  try {
    assert.equal(
      resolveWorkspaceEnvironmentFile(
        'customer-service',
        undefined,
        join(root, 'services', 'customer-service', 'dist'),
      ),
      resolve(generated),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('loads an explicitly selected environment file into the process', () => {
  const root = mkdtempSync(join(tmpdir(), 'kgpay-runtime-explicit-env-'));
  const environmentFile = join(root, 'auth-service.env');
  const variable = 'KG_PAY_RUNTIME_TEST_VALUE';
  const previousFile = process.env.KG_PAY_ENV_FILE;
  const previousValue = process.env[variable];
  writeFileSync(environmentFile, `${variable}=loaded\n`);
  process.env.KG_PAY_ENV_FILE = environmentFile;

  try {
    loadWorkspaceEnvironment('auth-service', root);
    assert.equal(process.env[variable], 'loaded');
  } finally {
    if (previousFile === undefined) {
      delete process.env.KG_PAY_ENV_FILE;
    } else {
      process.env.KG_PAY_ENV_FILE = previousFile;
    }
    if (previousValue === undefined) {
      delete process.env[variable];
    } else {
      process.env[variable] = previousValue;
    }
    rmSync(root, { recursive: true, force: true });
  }
});

test('rejects missing environment files and unsafe workspace names', () => {
  assert.throws(
    () =>
      resolveWorkspaceEnvironmentFile(
        'auth-service',
        'missing.env',
        undefined,
        tmpdir(),
      ),
    /auth-service environment file is missing/,
  );
  assert.throws(
    () => resolveWorkspaceEnvironmentFile('../secrets'),
    /lowercase workspace slug/,
  );
});

test('uses one exact-origin CORS policy and disables it for an empty list', () => {
  assert.deepEqual(
    createCorsOptions({
      NODE_ENV: 'development',
      CORS_ORIGINS: 'http://localhost:5173,https://staff.example.test',
    }),
    {
      origin: ['http://localhost:5173', 'https://staff.example.test'],
      credentials: false,
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Authorization',
        'Content-Type',
        'X-Correlation-Id',
        'X-CSRF-Token',
        'X-KGPay-Portal',
        'X-KGPay-Step-Up',
        'X-Step-Up-Proof',
      ],
    },
  );
  assert.equal(createCorsOptions({ CORS_ORIGINS: '' }).origin, false);
  assert.equal(
    createCorsOptions({ CORS_ORIGINS: 'https://portal.example.test' }, {
      credentials: true,
    }).credentials,
    true,
  );
  assert.doesNotMatch(
    createCorsOptions({}).allowedHeaders.join(','),
    /X-Service-(Client|Secret)/,
  );
});

test('rejects paths and insecure production CORS origins', () => {
  assert.throws(
    () =>
      readCorsOrigins({
        NODE_ENV: 'development',
        CORS_ORIGINS: 'http://localhost:5173/customer',
      }),
    /unsafe origin/,
  );
  assert.throws(
    () =>
      readCorsOrigins({
        NODE_ENV: 'production',
        CORS_ORIGINS: 'http://portal.example.test',
      }),
    /unsafe origin/,
  );
});

test('validates shared SMTP settings and retains safe local defaults', () => {
  assert.deepEqual(readSmtpConfig({ NODE_ENV: 'development' }), {
    host: '127.0.0.1',
    port: 1025,
    secure: false,
    requireTLS: false,
    from: 'no-reply@kgpay.local',
  });
  assert.throws(
    () => readSmtpConfig({ SMTP_PORT: '70000' }),
    /SMTP_PORT/,
  );
  assert.throws(
    () => readSmtpConfig({ SMTP_USER: 'mailer' }),
    /SMTP_USER and SMTP_PASSWORD/,
  );
});

test('requires a secure SMTP transport in production', () => {
  assert.throws(
    () =>
      readSmtpConfig({
        NODE_ENV: 'production',
        SMTP_HOST: 'smtp.example.test',
        SMTP_PORT: '587',
        SMTP_FROM: 'no-reply@example.test',
        SMTP_SECURE: 'false',
        SMTP_REQUIRE_TLS: 'false',
      }),
    /Production SMTP must use/,
  );
});
