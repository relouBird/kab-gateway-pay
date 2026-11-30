import { decryptContact, encryptContact, hashContactEmail } from './pii-crypto';

const encryptionKey = Buffer.alloc(32, 2);
const hashKey = Buffer.alloc(32, 3);

describe('customer contact protection', () => {
  it('encrypts contacts with AES-256-GCM and binds ciphertext to identity', () => {
    const contact = { email: 'customer@example.test', phone: '+237600000001' };
    const encrypted = encryptContact(
      contact,
      'identity-a',
      encryptionKey,
      hashKey,
    );

    expect(encrypted.ciphertext).not.toContain(contact.email);
    expect(decryptContact(encrypted, 'identity-a', encryptionKey)).toEqual(
      contact,
    );
    expect(() =>
      decryptContact(encrypted, 'identity-b', encryptionKey),
    ).toThrow();
  });

  it('uses the independent HMAC key for normalized email lookup', () => {
    expect(hashContactEmail(' CUSTOMER@example.test ', hashKey)).toBe(
      hashContactEmail('customer@example.test', hashKey),
    );
    expect(hashContactEmail('customer@example.test', hashKey)).not.toBe(
      hashContactEmail('customer@example.test', encryptionKey),
    );
  });
});
