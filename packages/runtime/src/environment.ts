import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

function assertWorkspaceName(workspaceName: string): void {
  if (!/^[a-z][a-z0-9-]*$/.test(workspaceName)) {
    throw new Error("Workspace name must be a lowercase workspace slug.");
  }
}

function findGeneratedEnvironmentFile(
  workspaceName: string,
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

  const fileName = `${workspaceName}.env`;
  const candidates = [...searchDirectories].map((directory) =>
    resolve(directory, ".generated", "env", fileName),
  );
  return candidates.find(existsSync);
}

export function resolveWorkspaceEnvironmentFile(
  workspaceName: string,
  configuredEnvironmentFile?: string,
  moduleDirectory?: string,
  workingDirectory = process.cwd(),
): string {
  assertWorkspaceName(workspaceName);
  const configuredPath = configuredEnvironmentFile?.trim();
  if (configuredPath) {
    const environmentFile = resolve(configuredPath);
    if (existsSync(environmentFile)) {
      return environmentFile;
    }

    throw new Error(
      `${workspaceName} environment file is missing; set KG_PAY_ENV_FILE or generate it with pnpm env:generate --target ${workspaceName}.`,
    );
  }

  const environmentFile = findGeneratedEnvironmentFile(
    workspaceName,
    moduleDirectory,
    workingDirectory,
  );
  if (!environmentFile) {
    throw new Error(
      `${workspaceName} environment file is missing; set KG_PAY_ENV_FILE or generate it with pnpm env:generate --target ${workspaceName}. Searched parent directories of the module and current working directory for .generated\\env\\${workspaceName}.env.`,
    );
  }

  return environmentFile;
}

export function loadWorkspaceEnvironment(
  workspaceName: string,
  moduleDirectory?: string,
): void {
  const environmentFile = resolveWorkspaceEnvironmentFile(
    workspaceName,
    process.env.KG_PAY_ENV_FILE,
    moduleDirectory,
  );
  process.loadEnvFile(environmentFile);
}
