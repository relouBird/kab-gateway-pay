import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, unlink, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { PartnerMediaMimeType } from "@kgpay/contracts";
import { PARTNER_CONFIG, type PartnerConfig } from "../config/partner.config";

const MIME_EXTENSIONS: Record<PartnerMediaMimeType, string> = {
  "image/jpeg": ".jpeg",
  "image/png": ".png",
  "image/webp": ".webp",
};

@Injectable()
export class PartnerMediaStore implements OnModuleInit {
  private rootDirectory!: string;

  constructor(@Inject(PARTNER_CONFIG) private readonly config: PartnerConfig) {}

  async onModuleInit(): Promise<void> {
    const configuredRoot = resolve(this.config.mediaStorageDirectory);
    const applicationRoot = await findPartnerServiceRoot(__dirname);
    assertOutsideApplicationRoot(configuredRoot, applicationRoot);
    await mkdir(configuredRoot, { recursive: true, mode: 0o755 });
    this.rootDirectory = await realpath(configuredRoot);
    assertOutsideApplicationRoot(this.rootDirectory, applicationRoot);
  }

  async write(
    id: string,
    mimeType: PartnerMediaMimeType,
    content: Buffer,
  ): Promise<void> {
    await writeFile(this.filePath(id, mimeType), content, {
      flag: "wx",
      mode: 0o644,
    });
  }

  async read(id: string, mimeType: PartnerMediaMimeType): Promise<Buffer> {
    return readFile(this.filePath(id, mimeType));
  }

  async remove(id: string, mimeType: PartnerMediaMimeType): Promise<void> {
    await unlink(this.filePath(id, mimeType));
  }

  private filePath(id: string, mimeType: PartnerMediaMimeType): string {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
      )
    ) {
      throw new Error("Partner media identifier is invalid.");
    }
    const extension = MIME_EXTENSIONS[mimeType];
    if (!extension) {
      throw new Error("Partner media type is invalid.");
    }
    return join(this.rootDirectory, `${id}${extension}`);
  }
}

async function findPartnerServiceRoot(startDirectory: string): Promise<string> {
  let directory = resolve(startDirectory);
  while (true) {
    try {
      const manifest: unknown = JSON.parse(
        await readFile(join(directory, "package.json"), "utf8"),
      );
      if (
        typeof manifest === "object" &&
        manifest !== null &&
        "name" in manifest &&
        manifest.name === "partner-service"
      ) {
        return realpath(directory);
      }
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !("code" in error) ||
        error.code !== "ENOENT"
      ) {
        throw error;
      }
    }

    const parentDirectory = dirname(directory);
    if (parentDirectory === directory) break;
    directory = parentDirectory;
  }
  throw new Error("Could not locate the partner-service release directory.");
}

function assertOutsideApplicationRoot(
  candidatePath: string,
  applicationRoot: string,
): void {
  const pathFromApplicationRoot = relative(applicationRoot, candidatePath);
  if (
    !pathFromApplicationRoot ||
    (!pathFromApplicationRoot.startsWith(`..${sep}`) &&
      pathFromApplicationRoot !== ".." &&
      !isAbsolute(pathFromApplicationRoot))
  ) {
    throw new Error(
      "PARTNER_MEDIA_STORAGE_DIR must point outside the partner-service release directory.",
    );
  }
}

export function sha256(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}
