"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const MAX_RELEASES = 5;
const RELEASE_ID_PATTERN = /^\d{8}T\d{6}Z$/;
const DEPLOYMENT_REFS = new Set(["main", "test"]);

function fail(message) {
  throw new Error(message);
}

function createReleaseId(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    fail("A valid release date is required.");
  }
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function normalizeArchiveEntry(entry) {
  return entry.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
}

function validateArchiveEntries(entries, expectedRef) {
  const normalized = entries.map(normalizeArchiveEntry).filter(Boolean);

  for (const entry of normalized) {
    const segments = entry.split("/");
    const isAuthServiceRuntimeDependency =
      entry === "services/auth-service/node_modules" ||
      entry.startsWith("services/auth-service/node_modules/");
    const isCustomerServiceRuntimeDependency =
      entry === "services/customer-service/node_modules" ||
      entry.startsWith("services/customer-service/node_modules/");
    const isPartnerServiceRuntimeDependency =
      entry === "services/partner-service/node_modules" ||
      entry.startsWith("services/partner-service/node_modules/");
    if (
      entry.startsWith("/") ||
      /^[A-Za-z]:/.test(entry) ||
      segments.includes("..") ||
      segments.some(
        (segment) =>
          (segment === "node_modules" &&
            !isAuthServiceRuntimeDependency &&
            !isCustomerServiceRuntimeDependency &&
            !isPartnerServiceRuntimeDependency) ||
          segment === ".env" ||
          segment.startsWith(".env."),
      )
    ) {
      fail(`Unsafe or forbidden archive entry: ${entry}`);
    }
  }

  if (!normalized.includes("manifest.json")) {
    fail("The archive does not contain manifest.json.");
  }
  return normalized;
}

function readManifest(releaseDir, expectedRef) {
  let manifest;
  try {
    manifest = JSON.parse(
      fs.readFileSync(path.join(releaseDir, "manifest.json"), "utf8"),
    );
  } catch (error) {
    fail(`Cannot read release manifest: ${error.message}`);
  }

  if (!DEPLOYMENT_REFS.has(expectedRef)) {
    fail("The expected deployment branch must be main or test.");
  }
  if (!manifest || !/^[0-9a-f]{40}$/i.test(manifest.commit)) {
    fail("The release manifest must contain a full commit identifier.");
  }
  if (manifest.ref !== expectedRef) {
    fail(
      `The artifact branch ${manifest.ref} does not match the deployment branch ${expectedRef}.`,
    );
  }
  if (typeof manifest.version !== "string" || !manifest.version) {
    fail("The release manifest must contain a version.");
  }
  return manifest;
}

function assertFile(rootDir, relativePath) {
  const filePath = path.join(rootDir, relativePath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    fail(`Required release file is missing: ${relativePath}`);
  }
}

function validateReleaseDirectory(releaseDir, expectedRef) {
  const manifest = readManifest(releaseDir, expectedRef);
  for (const relativePath of [
    "apps/customer-portal/dist/index.html",
    "apps/customer-portal/dist/favicon.svg",
    "apps/staff-portal/dist/index.html",
    "apps/staff-portal/dist/favicon.svg",
    "services/auth-service/package.json",
    "services/auth-service/dist/main.js",
    "services/auth-service/dist/cli/bootstrap-super-admin.js",
    "services/auth-service/node_modules/@kgpay/contracts/package.json",
    "services/auth-service/node_modules/@kgpay/runtime/package.json",
    "services/auth-service/node_modules/@kgpay/runtime/dist/index.js",
    "services/auth-service/node_modules/@nestjs/core/package.json",
    "services/auth-service/node_modules/@prisma/client/package.json",
    "services/auth-service/prisma/schema.prisma",
    "services/auth-service/prisma/migrations/migration_lock.toml",
  ]) {
    assertFile(releaseDir, relativePath);
  }

  for (const relativePath of [
    "services/customer-service/package.json",
    "services/customer-service/dist/main.js",
    "services/customer-service/dist/generated/prisma/client.js",
    "services/customer-service/node_modules/@kgpay/auth-guard/package.json",
    "services/customer-service/node_modules/@kgpay/contracts/package.json",
    "services/customer-service/node_modules/@kgpay/runtime/package.json",
    "services/customer-service/node_modules/@nestjs/core/package.json",
    "services/customer-service/node_modules/@prisma/adapter-pg/package.json",
    "services/customer-service/node_modules/@prisma/client/package.json",
    "services/customer-service/prisma.config.ts",
    "services/customer-service/prisma/schema.prisma",
    "services/customer-service/prisma/migrations/migration_lock.toml",
  ]) {
    assertFile(releaseDir, relativePath);
  }

  for (const relativePath of [
    "services/partner-service/package.json",
    "services/partner-service/dist/main.js",
    "services/partner-service/dist/generated/prisma/client.js",
    "services/partner-service/node_modules/@kgpay/auth-guard/package.json",
    "services/partner-service/node_modules/@kgpay/contracts/package.json",
    "services/partner-service/node_modules/@kgpay/runtime/package.json",
    "services/partner-service/node_modules/@nestjs/core/package.json",
    "services/partner-service/node_modules/@prisma/adapter-pg/package.json",
    "services/partner-service/node_modules/@prisma/client/package.json",
    "services/partner-service/node_modules/sharp/package.json",
    "services/partner-service/prisma.config.ts",
    "services/partner-service/prisma/schema.prisma",
    "services/partner-service/prisma/migrations/migration_lock.toml",
  ]) {
    assertFile(releaseDir, relativePath);
  }

  const partnerMigrationsDir = path.join(
    releaseDir,
    "services",
    "partner-service",
    "prisma",
    "migrations",
  );
  if (
    !fs.existsSync(partnerMigrationsDir) ||
    !fs.statSync(partnerMigrationsDir).isDirectory() ||
    !fs
      .readdirSync(partnerMigrationsDir, { withFileTypes: true })
      .some((entry) => {
        if (!entry.isDirectory()) return false;
        return fs.existsSync(
          path.join(partnerMigrationsDir, entry.name, "migration.sql"),
        );
      })
  ) {
    fail("The release must contain at least one partner-service migration.");
  }

  const customerMigrationsDir = path.join(
    releaseDir,
    "services",
    "customer-service",
    "prisma",
    "migrations",
  );
  if (
    !fs.existsSync(customerMigrationsDir) ||
    !fs.statSync(customerMigrationsDir).isDirectory() ||
    !fs
      .readdirSync(customerMigrationsDir, { withFileTypes: true })
      .some((entry) => {
        if (!entry.isDirectory()) return false;
        return fs.existsSync(
          path.join(customerMigrationsDir, entry.name, "migration.sql"),
        );
      })
  ) {
    fail("The release must contain at least one customer-service migration.");
  }

  const migrationsDir = path.join(
    releaseDir,
    "services",
    "auth-service",
    "prisma",
    "migrations",
  );
  if (
    !fs.existsSync(migrationsDir) ||
    !fs.statSync(migrationsDir).isDirectory() ||
    !fs.readdirSync(migrationsDir, { withFileTypes: true }).some((entry) => {
      if (!entry.isDirectory()) return false;
      return fs.existsSync(
        path.join(migrationsDir, entry.name, "migration.sql"),
      );
    })
  ) {
    fail("The release must contain at least one auth-service migration.");
  }

  const contractsDir = path.join(releaseDir, "packages", "contracts", "dist");
  if (
    !fs.existsSync(contractsDir) ||
    !fs.statSync(contractsDir).isDirectory()
  ) {
    fail("Required release directory is missing: packages/contracts/dist");
  }
  return manifest;
}

function listReleaseIds(historyDir) {
  return fs
    .readdirSync(historyDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && RELEASE_ID_PATTERN.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort();
}

function pruneHistory(historyDir) {
  const releaseIds = listReleaseIds(historyDir);
  const removeIds = releaseIds.slice(
    0,
    Math.max(0, releaseIds.length - MAX_RELEASES),
  );
  for (const releaseId of removeIds) {
    fs.rmSync(path.join(historyDir, releaseId), {
      recursive: true,
      force: false,
    });
  }
  return releaseIds.slice(removeIds.length);
}

function parseArguments(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    if (
      option !== "--archive" &&
      option !== "--deploy-root" &&
      option !== "--commit" &&
      option !== "--ref"
    ) {
      fail(`Unknown option ${option}.`);
    }
    const value = args[index + 1];
    if (!value || value.startsWith("--")) {
      fail(`${option} requires a value.`);
    }
    options[
      option.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
    ] = value;
    index += 1;
  }
  if (
    !options.archive ||
    !options.deployRoot ||
    !options.commit ||
    !options.ref
  ) {
    fail("--archive, --deploy-root, --commit, and --ref are required.");
  }
  if (!/^[0-9a-f]{40}$/i.test(options.commit)) {
    fail("--commit must be a full 40-character commit identifier.");
  }
  if (!DEPLOYMENT_REFS.has(options.ref)) {
    fail("--ref must be main or test.");
  }
  return options;
}

function applyRelease({
  archive,
  deployRoot,
  expectedCommit,
  expectedRef = "main",
  now = new Date(),
}) {
  if (
    !path.isAbsolute(archive) ||
    !fs.existsSync(archive) ||
    !fs.statSync(archive).isFile()
  ) {
    fail("The archive must be an existing absolute file path.");
  }
  if (!path.isAbsolute(deployRoot)) {
    fail("--deploy-root must be an absolute path.");
  }

  const rootDir = path.resolve(deployRoot);
  if (rootDir === path.parse(rootDir).root) {
    fail("--deploy-root cannot be a filesystem root.");
  }

  const releaseId = createReleaseId(now);
  const incomingDir = path.join(rootDir, "incoming");
  const historyDir = path.join(rootDir, "local-builds");
  const distDir = path.join(rootDir, "dist");
  const lockDir = path.join(rootDir, ".kgpay-deploy.lock");
  const stagingDir = path.join(incomingDir, `.staging-${releaseId}`);
  const releaseDir = path.join(historyDir, releaseId);
  const nextDistDir = path.join(rootDir, `.dist-next-${releaseId}`);
  const previousDistDir = path.join(rootDir, `.dist-previous-${releaseId}`);
  let lockCreated = false;
  let previousDistMoved = false;

  fs.mkdirSync(rootDir, { recursive: true });
  try {
    fs.mkdirSync(lockDir);
    lockCreated = true;
  } catch (error) {
    if (error.code === "EEXIST") {
      fail("Another PlanetHoster release is already running.");
    }
    throw error;
  }

  try {
    fs.mkdirSync(incomingDir, { recursive: true });
    fs.mkdirSync(historyDir, { recursive: true });
    if (
      fs.existsSync(releaseDir) ||
      fs.existsSync(stagingDir) ||
      fs.existsSync(nextDistDir)
    ) {
      fail(`Release target already exists: ${releaseId}`);
    }

    const entries = execFileSync("tar", ["-tzf", path.resolve(archive)], {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
    })
      .split(/\r?\n/)
      .filter(Boolean);
    validateArchiveEntries(entries, expectedRef);

    fs.mkdirSync(stagingDir);
    execFileSync("tar", ["-xzf", path.resolve(archive), "-C", stagingDir], {
      stdio: "inherit",
    });
    const manifest = validateReleaseDirectory(stagingDir, expectedRef);
    if (
      !/^[0-9a-f]{40}$/i.test(expectedCommit) ||
      manifest.commit.toLowerCase() !== expectedCommit.toLowerCase()
    ) {
      fail(
        "The archive commit does not match the requested deployment commit.",
      );
    }

    fs.renameSync(stagingDir, releaseDir);
    fs.cpSync(releaseDir, nextDistDir, {
      recursive: true,
      errorOnExist: true,
      force: false,
    });

    if (fs.existsSync(distDir)) {
      if (!fs.statSync(distDir).isDirectory()) {
        fail("The current dist path exists but is not a directory.");
      }
      if (fs.existsSync(previousDistDir)) {
        fail(
          "A previous dist backup already exists; refusing to overwrite it.",
        );
      }
      fs.renameSync(distDir, previousDistDir);
      previousDistMoved = true;
    }

    try {
      fs.renameSync(nextDistDir, distDir);
    } catch (error) {
      if (previousDistMoved) {
        fs.renameSync(previousDistDir, distDir);
        previousDistMoved = false;
      }
      throw error;
    }

    if (previousDistMoved) {
      fs.rmSync(previousDistDir, { recursive: true, force: false });
      previousDistMoved = false;
    }

    const retainedReleaseIds = pruneHistory(historyDir);
    return { releaseId, manifest, retainedReleaseIds };
  } catch (error) {
    if (fs.existsSync(stagingDir)) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }
    if (fs.existsSync(nextDistDir)) {
      fs.rmSync(nextDistDir, { recursive: true, force: true });
    }
    if (
      previousDistMoved &&
      !fs.existsSync(distDir) &&
      fs.existsSync(previousDistDir)
    ) {
      fs.renameSync(previousDistDir, distDir);
    }
    throw error;
  } finally {
    if (lockCreated) {
      fs.rmdirSync(lockDir);
    }
  }
}

function main() {
  const { archive, deployRoot, commit, ref } = parseArguments(
    process.argv.slice(2),
  );
  const result = applyRelease({
    archive,
    deployRoot,
    expectedCommit: commit,
    expectedRef: ref,
  });
  console.log(
    `Installed ${result.releaseId} from ${result.manifest.ref} (${result.manifest.version}); ` +
      `${result.retainedReleaseIds.length} dated releases retained.`,
  );
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {
  applyRelease,
  createReleaseId,
  parseArguments,
  pruneHistory,
  validateArchiveEntries,
};
