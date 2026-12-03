import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LocalDocumentStore } from './document-store';
import type { CustomerConfig } from '../config/customer.config';

const storageKey = '12345678-1234-1234-1234-123456789012';

function createConfig(documentStorageDirectory: string): CustomerConfig {
  return {
    nodeEnv: 'test',
    logLevel: 'error',
    databaseUrl: 'postgresql://localhost:5432/kgpay_customer?schema=customer',
    port: 3001,
    eventHmacSecret: Buffer.alloc(32, 1),
    jwtVerificationSecrets: ['A'.repeat(64)],
    authIssuer: 'https://auth.example.test',
    authAudience: 'kgpay-services',
    maxReapplications: 3,
    documentStorageDirectory,
    syntheticDocumentUploadsEnabled: false,
    piiEncryptionKey: Buffer.alloc(32, 2),
    piiHashKey: Buffer.alloc(32, 3),
    eventSignatureToleranceSeconds: 300,
  };
}

describe('LocalDocumentStore', () => {
  let temporaryDirectory: string | undefined;

  afterEach(async () => {
    if (temporaryDirectory) {
      await rm(temporaryDirectory, { recursive: true, force: true });
      temporaryDirectory = undefined;
    }
  });

  it('stores documents in a private directory outside the application root', async () => {
    temporaryDirectory = await mkdtemp(
      join(tmpdir(), 'kgpay-customer-documents-'),
    );
    const storageDirectory = join(temporaryDirectory, 'files');
    const store = new LocalDocumentStore(createConfig(storageDirectory));
    const content = Buffer.from('synthetic document');

    await store.onModuleInit();
    await store.write(storageKey, content);

    await expect(store.read(storageKey)).resolves.toEqual(content);
    await expect(readFile(join(storageDirectory, storageKey))).resolves.toEqual(
      content,
    );
    if (process.platform !== 'win32') {
      await expect(
        stat(storageDirectory).then((result) => result.mode & 0o777),
      ).resolves.toBe(0o700);
      await expect(
        stat(join(storageDirectory, storageKey)).then(
          (result) => result.mode & 0o777,
        ),
      ).resolves.toBe(0o600);
    }
  });

  it('rejects storage inside the customer-service application root', async () => {
    const applicationRoot = resolve(process.cwd());
    const store = new LocalDocumentStore(
      createConfig(join(applicationRoot, '.private-test-documents')),
    );

    await expect(store.onModuleInit()).rejects.toThrow(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must point outside the customer-service application root.',
    );
  });
});
