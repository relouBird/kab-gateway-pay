import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const environmentFileName = 'customer-service.env';

function findGeneratedEnvironmentFile(
  moduleDirectory: string | undefined,
  workingDirectory: string,
): string | undefined {
  const searchDirectories = new Set<string>();

  for (const startDirectory of [moduleDirectory, workingDirectory]) {
    if (!startDirectory) {
      continue;
    }

    let directory = resolve(startDirectory);
    for (let depth = 0; depth < 8; depth += 1) {
      searchDirectories.add(directory);
      const parentDirectory = dirname(directory);
      if (parentDirectory === directory) {
        break;
      }
      directory = parentDirectory;
    }
  }

  const candidates = [...searchDirectories].map((directory) =>
    resolve(directory, '.generated', 'env', environmentFileName),
  );
  return candidates.find(existsSync);
}

export function resolveEnvironmentFile(
  configuredEnvironmentFile?: string,
  moduleDirectory?: string,
  workingDirectory = process.cwd(),
): string {
  const configuredPath = configuredEnvironmentFile?.trim();
  if (configuredPath) {
    const environmentFile = resolve(configuredPath);
    if (existsSync(environmentFile)) {
      return environmentFile;
    }

    throw new Error(
      'Customer-service environment file is missing; set KG_PAY_ENV_FILE or generate it with pnpm env:generate.',
    );
  }

  const environmentFile = findGeneratedEnvironmentFile(
    moduleDirectory,
    workingDirectory,
  );

  if (!environmentFile) {
    throw new Error(
      `Customer-service environment file is missing; set KG_PAY_ENV_FILE or generate it with pnpm env:generate. Searched parent directories of the module and current working directory for .generated\\env\\${environmentFileName}.`,
    );
  }

  return environmentFile;
}

export function loadEnvironment(): void {
  const configuredEnvironmentFile = process.env.KG_PAY_ENV_FILE?.trim();
  const environmentFile = configuredEnvironmentFile
    ? resolveEnvironmentFile(configuredEnvironmentFile)
    : resolveEnvironmentFile(undefined, __dirname);
  process.loadEnvFile(environmentFile);
}
