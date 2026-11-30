import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';

export interface EncryptedContact {
  ciphertext: string;
  iv: string;
  authTag: string;
  emailSearchHash: string;
}

export interface CustomerContact {
  email: string;
  phone: string;
}

export function encryptContact(
  contact: CustomerContact,
  identityId: string,
  encryptionKey: Buffer,
  hashKey: Buffer,
): EncryptedContact {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
  cipher.setAAD(Buffer.from(identityId, 'utf8'));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(contact), 'utf8'),
    cipher.final(),
  ]);
  return {
    ciphertext: ciphertext.toString('base64url'),
    iv: iv.toString('base64url'),
    authTag: cipher.getAuthTag().toString('base64url'),
    emailSearchHash: hashContactEmail(contact.email, hashKey),
  };
}

export function decryptContact(
  encrypted: Pick<EncryptedContact, 'ciphertext' | 'iv' | 'authTag'>,
  identityId: string,
  encryptionKey: Buffer,
): CustomerContact {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    encryptionKey,
    Buffer.from(encrypted.iv, 'base64url'),
  );
  decipher.setAAD(Buffer.from(identityId, 'utf8'));
  decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64url'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
  const contact: unknown = JSON.parse(plaintext);
  if (
    !contact ||
    typeof contact !== 'object' ||
    !('email' in contact) ||
    !('phone' in contact) ||
    typeof contact.email !== 'string' ||
    typeof contact.phone !== 'string'
  ) {
    throw new Error('The encrypted customer contact has an invalid shape.');
  }
  return { email: contact.email, phone: contact.phone };
}

export function hashContactEmail(email: string, hashKey: Buffer): string {
  return createHmac('sha256', hashKey)
    .update(email.trim().toLowerCase(), 'utf8')
    .digest('hex');
}
