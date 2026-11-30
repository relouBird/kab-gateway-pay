import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export interface EncryptedProfile {
  ciphertext: string;
  iv: string;
  authTag: string;
}

export function encryptProfile(
  profile: Record<string, unknown>,
  identityId: string,
  fileId: string,
  key: Buffer,
): EncryptedProfile {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(`${identityId}:${fileId}`, 'utf8'));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(profile), 'utf8'),
    cipher.final(),
  ]);
  return {
    ciphertext: ciphertext.toString('base64url'),
    iv: iv.toString('base64url'),
    authTag: cipher.getAuthTag().toString('base64url'),
  };
}

export function decryptProfile(
  encrypted: EncryptedProfile,
  identityId: string,
  fileId: string,
  key: Buffer,
): Record<string, unknown> {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(encrypted.iv, 'base64url'),
  );
  decipher.setAAD(Buffer.from(`${identityId}:${fileId}`, 'utf8'));
  decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64url'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
  const value: unknown = JSON.parse(plaintext);
  if (!isRecord(value)) {
    throw new Error('The encrypted customer profile has an invalid shape.');
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
