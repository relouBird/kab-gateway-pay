import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { resolveEnvironmentFile } from './environment';

describe('resolveEnvironmentFile', () => {
  let temporaryRoot: string;

  beforeEach(() => {
    temporaryRoot = mkdtempSync(join(tmpdir(), 'kgpay-customer-env-'));
  });

  afterEach(() => {
    rmSync(temporaryRoot, { recursive: true, force: true });
  });

  it('finds the generated file from the service workspace working directory', () => {
    const workspaceDirectory = join(
      temporaryRoot,
      'services',
      'customer-service',
    );
    const environmentFile = join(
      temporaryRoot,
      '.generated',
      'env',
      'customer-service.env',
    );
    mkdirSync(join(temporaryRoot, '.generated', 'env'), { recursive: true });
    writeFileSync(environmentFile, 'NODE_ENV=test\n');

    expect(
      resolveEnvironmentFile(undefined, undefined, workspaceDirectory),
    ).toBe(resolve(environmentFile));
  });

  it('finds the generated file when the workspace is the current directory', () => {
    const workspaceDirectory = join(
      temporaryRoot,
      'services',
      'customer-service',
    );
    const environmentFile = join(
      temporaryRoot,
      '.generated',
      'env',
      'customer-service.env',
    );
    mkdirSync(join(temporaryRoot, '.generated', 'env'), { recursive: true });
    writeFileSync(environmentFile, 'NODE_ENV=test\n');

    expect(
      resolveEnvironmentFile(
        undefined,
        join(workspaceDirectory, 'src', 'config'),
        workspaceDirectory,
      ),
    ).toBe(resolve(environmentFile));
  });

  it('finds the generated file from the source module directory', () => {
    const moduleDirectory = join(
      temporaryRoot,
      'services',
      'customer-service',
      'src',
      'config',
    );
    const environmentFile = join(
      temporaryRoot,
      '.generated',
      'env',
      'customer-service.env',
    );
    mkdirSync(join(temporaryRoot, '.generated', 'env'), { recursive: true });
    writeFileSync(environmentFile, 'NODE_ENV=test\n');

    expect(
      resolveEnvironmentFile(
        undefined,
        moduleDirectory,
        join(temporaryRoot, 'services', 'customer-service'),
      ),
    ).toBe(resolve(environmentFile));
  });
});
