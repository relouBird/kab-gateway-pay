import { Injectable, type OnModuleInit } from '@nestjs/common';
import { mkdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { Inject } from '@nestjs/common';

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
    await mkdir(this.config.documentStorageDirectory, { recursive: true });
    this.root = await realpath(this.config.documentStorageDirectory);
    assertPrivatePath(this.root);
  }

  async write(storageKey: string, content: Buffer): Promise<void> {
    await writeFile(this.resolveStorageKey(storageKey), content, {
      flag: 'wx',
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
