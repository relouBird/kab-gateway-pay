import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { PartnerContactInput } from "@kgpay/contracts";

export interface EncryptedContacts {
  contactsCiphertext: string | null;
  contactsIv: string | null;
  contactsAuthTag: string | null;
}

export function encryptContacts(
  contacts: PartnerContactInput[],
  key: Buffer,
): EncryptedContacts {
  if (!contacts.length) {
    return {
      contactsCiphertext: null,
      contactsIv: null,
      contactsAuthTag: null,
    };
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(contacts), "utf8"),
    cipher.final(),
  ]);
  return {
    contactsCiphertext: ciphertext.toString("base64url"),
    contactsIv: iv.toString("base64url"),
    contactsAuthTag: cipher.getAuthTag().toString("base64url"),
  };
}

export function decryptContacts(
  encrypted: EncryptedContacts,
  key: Buffer,
): PartnerContactInput[] {
  if (
    !encrypted.contactsCiphertext ||
    !encrypted.contactsIv ||
    !encrypted.contactsAuthTag
  ) {
    return [];
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(encrypted.contactsIv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(encrypted.contactsAuthTag, "base64url"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encrypted.contactsCiphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
  return JSON.parse(plaintext) as PartnerContactInput[];
}
