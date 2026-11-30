const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { PERMISSION_CATALOG_VERSION } = require('@kgpay/contracts');
const {
  AccessTokenGuard,
  PermissionGuard,
} = require('../dist/index.js');

const issuer = 'https://auth.example.test';
const audience = 'kgpay-services';
const secret = randomBytes(64).toString('base64url');

function signedToken(overrides = {}) {
  return jwt.sign(
    {
      sid: 'session-id',
      typ: 'CUSTOMER',
      roles: ['CUSTOMER'],
      permissions: ['customer.self.read'],
      pv: PERMISSION_CATALOG_VERSION,
      amr: ['pwd', 'otp'],
      ...overrides,
    },
    secret,
    {
      algorithm: 'HS256',
      issuer,
      audience,
      subject: 'identity-id',
      expiresIn: '5m',
    },
  );
}

function contextFor(token) {
  const request = {
    header: (name) =>
      name === 'authorization' ? `Bearer ${token}` : undefined,
  };
  return {
    request,
    context: {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    },
  };
}

test('AccessTokenGuard verifies an access token and attaches its auth context', () => {
  const { request, context } = contextFor(signedToken());
  const guard = new AccessTokenGuard({
    issuer,
    audience,
    verificationSecrets: [secret],
  });

  assert.equal(guard.canActivate(context), true);
  assert.deepEqual(request.auth, {
    identityId: 'identity-id',
    sessionId: 'session-id',
    subjectType: 'CUSTOMER',
    roles: ['CUSTOMER'],
    permissions: ['customer.self.read'],
  });
});

test('AccessTokenGuard rejects a token with an unknown permission', () => {
  const { context } = contextFor(
    signedToken({ permissions: ['customer.permission.unknown'] }),
  );
  const guard = new AccessTokenGuard({
    issuer,
    audience,
    verificationSecrets: [secret],
  });

  assert.throws(() => guard.canActivate(context), {
    message: 'Invalid access token.',
  });
});

test('PermissionGuard rejects requests missing a required permission', () => {
  const { context } = contextFor('');
  context.switchToHttp().getRequest().auth = {
    identityId: 'identity-id',
    sessionId: 'session-id',
    subjectType: 'CUSTOMER',
    roles: ['CUSTOMER'],
    permissions: [],
  };
  const guard = new PermissionGuard({
    getAllAndOverride: () => ['customer.self.read'],
  });

  assert.throws(() => guard.canActivate(context), {
    message: 'You do not have permission to perform this action.',
  });
});
