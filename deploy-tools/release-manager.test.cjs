"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  applyRelease,
  createReleaseId,
  parseArguments,
  validateArchiveEntries,
} = require("./release-manager.cjs");

function createReleaseArchive(
  t,
  rootDir,
  commit = "a".repeat(40),
  omittedFiles = [],
  ref = "main",
) {
  const sourceDir = path.join(rootDir, "source");
  const archive = path.join(rootDir, "incoming.tar.gz");
  const files = {
    "manifest.json": JSON.stringify({ commit, ref, version: "0.0.1" }),
    "apps/customer-portal/dist/index.html": "<html>customer</html>",
    "apps/customer-portal/dist/favicon.svg": "<svg />",
    "apps/staff-portal/dist/index.html": "<html>staff</html>",
    "apps/staff-portal/dist/favicon.svg": "<svg />",
    "services/auth-service/package.json": JSON.stringify({
      name: "auth-service",
    }),
    "services/auth-service/dist/main.js": "module.exports = {};",
    "services/auth-service/dist/cli/bootstrap-super-admin.js":
      "module.exports = {};",
    "services/auth-service/node_modules/@kgpay/contracts/package.json": "{}",
    "services/auth-service/node_modules/@kgpay/runtime/package.json": "{}",
    "services/auth-service/node_modules/@kgpay/runtime/dist/index.js":
      "module.exports = {};",
    "services/auth-service/node_modules/@nestjs/core/package.json": "{}",
    "services/auth-service/node_modules/@prisma/client/package.json": "{}",
    "services/auth-service/prisma/schema.prisma": "datasource db {}",
    "services/auth-service/prisma/migrations/migration_lock.toml":
      'provider = "postgresql"',
    "services/auth-service/prisma/migrations/20261122000000_init/migration.sql":
      "CREATE TABLE test (id integer);",
    "packages/contracts/dist/index.js": "module.exports = {};",
  };
  Object.assign(files, {
    "services/customer-service/package.json": JSON.stringify({
      name: "customer-service",
    }),
    "services/customer-service/dist/main.js": "module.exports = {};",
    "services/customer-service/dist/generated/prisma/client.js":
      "module.exports = {};",
    "services/customer-service/node_modules/@kgpay/auth-guard/package.json":
      "{}",
    "services/customer-service/node_modules/@kgpay/contracts/package.json":
      "{}",
    "services/customer-service/node_modules/@kgpay/runtime/package.json": "{}",
    "services/customer-service/node_modules/@nestjs/core/package.json": "{}",
    "services/customer-service/node_modules/@prisma/adapter-pg/package.json":
      "{}",
    "services/customer-service/node_modules/@prisma/client/package.json": "{}",
    "services/customer-service/prisma.config.ts": "export default {};",
    "services/customer-service/prisma/schema.prisma": "datasource db {}",
    "services/customer-service/prisma/migrations/migration_lock.toml":
      'provider = "postgresql"',
    "services/customer-service/prisma/migrations/20261122000000_init/migration.sql":
      "CREATE TABLE customer_test (id integer);",
    "services/partner-service/package.json": JSON.stringify({
      name: "partner-service",
    }),
    "services/partner-service/dist/main.js": "module.exports = {};",
    "services/partner-service/dist/generated/prisma/client.js":
      "module.exports = {};",
    "services/partner-service/node_modules/@kgpay/auth-guard/package.json":
      "{}",
    "services/partner-service/node_modules/@kgpay/contracts/package.json": "{}",
    "services/partner-service/node_modules/@kgpay/runtime/package.json": "{}",
    "services/partner-service/node_modules/@nestjs/core/package.json": "{}",
    "services/partner-service/node_modules/@prisma/adapter-pg/package.json":
      "{}",
    "services/partner-service/node_modules/@prisma/client/package.json": "{}",
    "services/partner-service/node_modules/sharp/package.json": "{}",
    "services/partner-service/prisma.config.ts": "export default {};",
    "services/partner-service/prisma/schema.prisma": "datasource db {}",
    "services/partner-service/prisma/migrations/migration_lock.toml":
      'provider = "postgresql"',
    "services/partner-service/prisma/migrations/20261203000000_init/migration.sql":
      "CREATE TABLE partner_test (id integer);",
  });

  for (const [relativePath, contents] of Object.entries(files)) {
    if (omittedFiles.includes(relativePath)) continue;
    const filePath = path.join(sourceDir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents);
  }
  execFileSync("tar", ["-czf", archive, "-C", sourceDir, "."]);
  return archive;
}

function createTempDirectory(t) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "kgpay-release-"));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  return rootDir;
}

test("release promotion keeps a dated history and atomically updates dist", (t) => {
  const tempDir = createTempDirectory(t);
  const commit = "a".repeat(40);
  const archive = createReleaseArchive(t, tempDir, commit);
  const deployRoot = path.join(tempDir, "planet-host");
  const now = new Date("2026-11-24T17:00:00.000Z");

  const result = applyRelease({
    archive,
    deployRoot,
    expectedCommit: commit,
    now,
  });

  assert.equal(result.releaseId, "20261124T170000Z");
  assert.equal(result.manifest.ref, "main");
  assert.equal(
    fs.readFileSync(
      path.join(
        deployRoot,
        "dist",
        "apps",
        "customer-portal",
        "dist",
        "index.html",
      ),
      "utf8",
    ),
    "<html>customer</html>",
  );
  assert.equal(
    fs.readFileSync(
      path.join(
        deployRoot,
        "dist",
        "apps",
        "staff-portal",
        "dist",
        "favicon.svg",
      ),
      "utf8",
    ),
    "<svg />",
  );
  assert.equal(
    fs.existsSync(
      path.join(
        deployRoot,
        "dist",
        "services",
        "auth-service",
        "node_modules",
        "@nestjs",
        "core",
        "package.json",
      ),
    ),
    true,
  );
  assert.equal(
    fs.existsSync(
      path.join(
        deployRoot,
        "dist",
        "services",
        "partner-service",
        "dist",
        "main.js",
      ),
    ),
    true,
  );
  assert.equal(
    fs.existsSync(
      path.join(
        deployRoot,
        "dist",
        "services",
        "partner-service",
        "node_modules",
        "sharp",
        "package.json",
      ),
    ),
    true,
  );
  assert.equal(
    fs.existsSync(
      path.join(
        deployRoot,
        "dist",
        "services",
        "customer-service",
        "dist",
        "main.js",
      ),
    ),
    true,
  );
  assert.equal(
    fs.existsSync(
      path.join(
        deployRoot,
        "dist",
        "services",
        "customer-service",
        "node_modules",
        "@nestjs",
        "core",
        "package.json",
      ),
    ),
    true,
  );
  assert.equal(
    fs.readFileSync(
      path.join(
        deployRoot,
        "local-builds",
        result.releaseId,
        "services",
        "auth-service",
        "dist",
        "main.js",
      ),
      "utf8",
    ),
    "module.exports = {};",
  );
  assert.equal(
    fs.existsSync(
      path.join(deployRoot, "local-builds", result.releaseId, ".env"),
    ),
    false,
  );
});

test("release promotion accepts test artifacts and rejects branch mismatches", (t) => {
  const tempDir = createTempDirectory(t);
  const commit = "a".repeat(40);
  const archive = createReleaseArchive(t, tempDir, commit, [], "test");

  const result = applyRelease({
    archive,
    deployRoot: path.join(tempDir, "test-planet-host"),
    expectedCommit: commit,
    expectedRef: "test",
  });

  assert.equal(result.manifest.ref, "test");
  assert.throws(
    () =>
      applyRelease({
        archive,
        deployRoot: path.join(tempDir, "production-planet-host"),
        expectedCommit: commit,
        expectedRef: "main",
      }),
    /does not match the deployment branch main/,
  );
});

test("releases require the customer-service runtime and migrations", (t) => {
  const missingFile =
    "services/customer-service/prisma/migrations/20261122000000_init/migration.sql";
  const tempDir = createTempDirectory(t);
  const archive = createReleaseArchive(t, tempDir, "a".repeat(40), [
    missingFile,
  ]);

  assert.throws(
    () =>
      applyRelease({
        archive,
        deployRoot: path.join(tempDir, "planet-host"),
        expectedCommit: "a".repeat(40),
      }),
    /at least one customer-service migration/,
  );
});

test("releases require the partner-service runtime, sharp and migrations", (t) => {
  for (const missingFile of [
    "services/partner-service/dist/main.js",
    "services/partner-service/node_modules/sharp/package.json",
    "services/partner-service/prisma/migrations/20261203000000_init/migration.sql",
  ]) {
    const tempDir = createTempDirectory(t);
    const archive = createReleaseArchive(t, tempDir, "a".repeat(40), [
      missingFile,
    ]);

    assert.throws(
      () =>
        applyRelease({
          archive,
          deployRoot: path.join(tempDir, "planet-host"),
          expectedCommit: "a".repeat(40),
        }),
      missingFile.includes("migration.sql")
        ? /at least one partner-service migration/
        : new RegExp(
            `Required release file is missing: ${missingFile.replaceAll("/", "\\/").replaceAll(".", "\\.")}`,
          ),
    );
  }
});

test("release manager requires an allowed deployment ref", () => {
  assert.deepEqual(
    parseArguments([
      "--archive",
      "release.tar.gz",
      "--deploy-root",
      "/home/deploy",
      "--commit",
      "a".repeat(40),
      "--ref",
      "test",
    ]),
    {
      archive: "release.tar.gz",
      deployRoot: "/home/deploy",
      commit: "a".repeat(40),
      ref: "test",
    },
  );
  assert.throws(
    () =>
      parseArguments([
        "--archive",
        "release.tar.gz",
        "--deploy-root",
        "/home/deploy",
        "--commit",
        "a".repeat(40),
        "--ref",
        "dev",
      ]),
    /--ref must be main or test/,
  );
});

test("release promotion rejects missing required assets and runtime dependencies", (t) => {
  for (const missingFile of [
    "apps/staff-portal/dist/favicon.svg",
    "services/auth-service/dist/cli/bootstrap-super-admin.js",
    "services/auth-service/node_modules/@kgpay/runtime/package.json",
    "services/auth-service/node_modules/@kgpay/runtime/dist/index.js",
  ]) {
    const tempDir = createTempDirectory(t);
    const archive = createReleaseArchive(t, tempDir, "a".repeat(40), [
      missingFile,
    ]);

    assert.throws(
      () =>
        applyRelease({
          archive,
          deployRoot: path.join(tempDir, "planet-host"),
          expectedCommit: "a".repeat(40),
        }),
      new RegExp(
        `Required release file is missing: ${missingFile.replaceAll("/", "\\/").replaceAll(".", "\\.")}`,
      ),
    );
  }
});

test("release promotion retains only the five newest dated releases", (t) => {
  const tempDir = createTempDirectory(t);
  const commit = "a".repeat(40);
  const archive = createReleaseArchive(t, tempDir, commit);
  const deployRoot = path.join(tempDir, "planet-host");
  const historyDir = path.join(deployRoot, "local-builds");
  fs.mkdirSync(historyDir, { recursive: true });
  const olderIds = [
    "20261119T120000Z",
    "20261120T120000Z",
    "20261121T120000Z",
    "20261122T120000Z",
    "20261123T120000Z",
  ];
  for (const releaseId of olderIds) {
    fs.mkdirSync(path.join(historyDir, releaseId));
  }
  fs.mkdirSync(path.join(historyDir, "keep-manual-notes"));

  const result = applyRelease({
    archive,
    deployRoot,
    expectedCommit: commit,
    now: new Date("2026-11-24T17:00:00.000Z"),
  });

  assert.equal(result.retainedReleaseIds.length, 5);
  assert.equal(fs.existsSync(path.join(historyDir, olderIds[0])), false);
  assert.equal(fs.existsSync(path.join(historyDir, olderIds[1])), true);
  assert.equal(fs.existsSync(path.join(historyDir, "keep-manual-notes")), true);
});

test("release promotion rejects an archive that does not match the requested commit", (t) => {
  const tempDir = createTempDirectory(t);
  const archive = createReleaseArchive(t, tempDir, "a".repeat(40));

  assert.throws(
    () =>
      applyRelease({
        archive,
        deployRoot: path.join(tempDir, "planet-host"),
        expectedCommit: "b".repeat(40),
      }),
    /does not match the requested deployment commit/,
  );
});

test("release metadata uses a UTC date identifier and rejects unsafe archive paths", () => {
  assert.equal(
    createReleaseId(new Date("2026-11-24T17:00:00.000Z")),
    "20261124T170000Z",
  );
  assert.throws(
    () => validateArchiveEntries(["./manifest.json", "../outside.txt"]),
    /Unsafe or forbidden/,
  );
  assert.throws(
    () => validateArchiveEntries(["./manifest.json", "./.env"]),
    /Unsafe or forbidden/,
  );
  assert.throws(
    () =>
      validateArchiveEntries([
        "./manifest.json",
        "./apps/customer-portal/node_modules/package.json",
      ]),
    /Unsafe or forbidden/,
  );
  assert.deepEqual(
    validateArchiveEntries(
      [
        "./manifest.json",
        "./services/auth-service/node_modules/@nestjs/core/package.json",
      ],
      "main",
    ),
    [
      "manifest.json",
      "services/auth-service/node_modules/@nestjs/core/package.json",
    ],
  );
  assert.deepEqual(
    validateArchiveEntries(
      [
        "./manifest.json",
        "./services/customer-service/node_modules/@nestjs/core/package.json",
      ],
      "main",
    ),
    [
      "manifest.json",
      "services/customer-service/node_modules/@nestjs/core/package.json",
    ],
  );
  assert.deepEqual(
    validateArchiveEntries(
      [
        "./manifest.json",
        "./services/partner-service/node_modules/sharp/package.json",
      ],
      "main",
    ),
    [
      "manifest.json",
      "services/partner-service/node_modules/sharp/package.json",
    ],
  );
});
