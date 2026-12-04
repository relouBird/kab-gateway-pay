import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  chmod,
  mkdir,
  readFile,
  realpath,
  unlink,
  writeFile,
} from 'node:fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';

export const DOCUMENT_STORE = Symbol('DOCUMENT_STORE');

export interface DocumentStore {
  write(storageKey: string, content: Buffer): Promise<void>;
  read(storageKey: string): Promise<Buffer>;
  remove(storageKey: string): Promise<void>;
}

@Injectable()
export class LocalDocumentStore implements DocumentStore, OnModuleInit {
  private root!: string;

  constructor(
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  async onModuleInit(): Promise<void> {
    const configuredRoot = resolve(this.config.documentStorageDirectory);
    const servicePackageRoot = await findCustomerServiceRoot();
    const applicationRoot =
      basename(servicePackageRoot) === 'runtime'
        ? dirname(servicePackageRoot)
        : servicePackageRoot;
    assertOutsideApplicationRoot(configuredRoot, applicationRoot);
    await mkdir(configuredRoot, { recursive: true, mode: 0o700 });
    this.root = await realpath(configuredRoot);
    assertOutsideApplicationRoot(this.root, applicationRoot);
    await chmod(this.root, 0o700);
    assertPrivatePath(this.root);
  }

  async write(storageKey: string, content: Buffer): Promise<void> {
    await writeFile(this.resolveStorageKey(storageKey), content, {
      flag: 'wx',
      mode: 0o600,
    });
  }

  read(storageKey: string): Promise<Buffer> {
    return readFile(this.resolveStorageKey(storageKey));
  }

  async remove(storageKey: string): Promise<void> {
    await unlink(this.resolveStorageKey(storageKey));
  }

  private resolveStorageKey(storageKey: string): string {
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(storageKey)) {
      throw new Error('Invalid document storage key.');
    }
    const fullPath = resolve(this.root, storageKey);
    const pathFromRoot = relative(this.root, fullPath);
    if (
      !pathFromRoot ||
      pathFromRoot.startsWith(`..${sep}`) ||
      isAbsolute(pathFromRoot)
    ) {
      throw new Error('Invalid document storage path.');
    }
    return fullPath;
  }
}

async function findCustomerServiceRoot(): Promise<string> {
  const startDirectories = [process.cwd(), join(process.cwd(), 'runtime')];
  for (const startDirectory of startDirectories) {
    const applicationRoot = await findCustomerServiceRootFrom(startDirectory);
    if (applicationRoot) return applicationRoot;
  }
  throw new Error('Could not locate the customer-service application root.');
}

async function findCustomerServiceRootFrom(
  startDirectory: string,
): Promise<string | undefined> {
  let directory = resolve(startDirectory);
  while (true) {
    try {
      const manifest: unknown = JSON.parse(
        await readFile(join(directory, 'package.json'), 'utf8'),
      );
      if (
        typeof manifest === 'object' &&
        manifest !== null &&
        'name' in manifest &&
        manifest.name === 'customer-service'
      ) {
        return realpath(directory);
      }
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'ENOENT'
      ) {
        throw error;
      }
    }

    const parentDirectory = dirname(directory);
    if (parentDirectory === directory) break;
    directory = parentDirectory;
  }
  return undefined;
}

function assertOutsideApplicationRoot(
  candidatePath: string,
  applicationRoot: string,
): void {
  const pathFromApplicationRoot = relative(applicationRoot, candidatePath);
  if (
    !pathFromApplicationRoot ||
    (!pathFromApplicationRoot.startsWith(`..${sep}`) &&
      pathFromApplicationRoot !== '..' &&
      !isAbsolute(pathFromApplicationRoot))
  ) {
    throw new Error(
      'CUSTOMER_DOCUMENT_STORAGE_DIR must point outside the customer-service application root.',
    );
  }
}

function assertPrivatePath(path: string): void {
  const segments = path.split(/[\\/]+/).map((segment) => segment.toLowerCase());
  if (
    segments.some((segment) =>
      ['public', 'static', 'wwwroot', 'dist', 'build'].includes(segment),
    )
  ) {
    throw new Error(
      'Customer document storage resolves inside a webroot or generated build directory.',
    );
  }
}
