import { decryptContacts, encryptContacts } from "./contact-crypto";

describe("partner contact encryption", () => {
  it("encrypts contact data and restores it only with the configured key", () => {
    const key = Buffer.alloc(32, 7);
    const contacts = [
      {
        label: "Operations inbox",
        email: "ops@example.invalid",
        phone: "+237600000000",
      },
    ];

    const encrypted = encryptContacts(contacts, key);

    expect(encrypted.contactsCiphertext).not.toContain("ops@example.invalid");
    expect(encrypted.contactsCiphertext).not.toContain("+237600000000");
    expect(decryptContacts(encrypted, key)).toEqual(contacts);
    expect(() => decryptContacts(encrypted, Buffer.alloc(32, 8))).toThrow();
  });
});
