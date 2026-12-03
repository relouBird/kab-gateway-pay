import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import sharp from "sharp";
import {
  PARTNER_MEDIA_MAX_BYTES,
  type PartnerMediaAsset,
  type PartnerMediaMimeType,
} from "@kgpay/contracts";
import { createUuidV7 } from "../common/uuid-v7";
import { PrismaService } from "../database/prisma.service";
import { PartnerMediaStore, sha256 } from "./partner-media-store.service";

export interface UploadedPartnerImage {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

const MIME_TO_DATABASE: Record<PartnerMediaMimeType, "JPEG" | "PNG" | "WEBP"> =
  {
    "image/jpeg": "JPEG",
    "image/png": "PNG",
    "image/webp": "WEBP",
  };
const DATABASE_TO_MIME = {
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
} as const satisfies Record<"JPEG" | "PNG" | "WEBP", PartnerMediaMimeType>;

@Injectable()
export class CatalogMediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly store: PartnerMediaStore,
  ) {}

  async list(): Promise<PartnerMediaAsset[]> {
    const media = await this.prisma.partnerMedia.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });
    return media.map((asset) =>
      this.toResponse(
        asset.id,
        asset.mimeType,
        asset.sizeBytes,
        asset.createdAt,
      ),
    );
  }

  async upload(
    file: UploadedPartnerImage | undefined,
    actorId: string,
  ): Promise<PartnerMediaAsset> {
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      file.size !== file.buffer.byteLength ||
      file.size < 1 ||
      file.size > PARTNER_MEDIA_MAX_BYTES
    ) {
      throw new BadRequestException(
        `Image must be no larger than ${PARTNER_MEDIA_MAX_BYTES} bytes.`,
      );
    }

    const { content, mimeType } = await this.normalizeImage(file);
    const digest = sha256(content);
    const existing = await this.prisma.partnerMedia.findUnique({
      where: { sha256: digest },
    });
    if (existing) {
      await this.ensureStoredFile(
        existing.id,
        existing.mimeType,
        content,
        digest,
      );
      return this.toResponse(
        existing.id,
        existing.mimeType,
        existing.sizeBytes,
        existing.createdAt,
      );
    }

    const id = createUuidV7();
    await this.store.write(id, mimeType, content);
    try {
      const asset = await this.prisma.partnerMedia.create({
        data: {
          id,
          sha256: digest,
          mimeType: MIME_TO_DATABASE[mimeType],
          sizeBytes: content.byteLength,
          createdBy: actorId,
        },
        select: {
          id: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
        },
      });
      return this.toResponse(
        asset.id,
        asset.mimeType,
        asset.sizeBytes,
        asset.createdAt,
      );
    } catch (error) {
      try {
        await this.store.remove(id, mimeType);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Partner media persistence failed and its temporary file could not be removed.",
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const duplicate = await this.prisma.partnerMedia.findUnique({
          where: { sha256: digest },
        });
        if (duplicate) {
          await this.ensureStoredFile(
            duplicate.id,
            duplicate.mimeType,
            content,
            digest,
          );
          return this.toResponse(
            duplicate.id,
            duplicate.mimeType,
            duplicate.sizeBytes,
            duplicate.createdAt,
          );
        }
      }
      throw error;
    }
  }

  async getPublicAsset(id: string): Promise<{
    content: Buffer;
    mimeType: PartnerMediaMimeType;
    sha256: string;
  }> {
    const asset = await this.prisma.partnerMedia.findUnique({
      where: { id },
      select: { id: true, mimeType: true, sha256: true },
    });
    if (!asset) throw new NotFoundException("Partner media not found.");
    const mimeType = DATABASE_TO_MIME[asset.mimeType];
    try {
      const content = await this.store.read(asset.id, mimeType);
      if (sha256(content) !== asset.sha256) {
        throw new InternalServerErrorException(
          "Stored partner media failed integrity validation.",
        );
      }
      return { content, mimeType, sha256: asset.sha256 };
    } catch (error) {
      if (error instanceof InternalServerErrorException) throw error;
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        throw new InternalServerErrorException(
          "Stored partner media is unavailable.",
        );
      }
      throw error;
    }
  }

  private async normalizeImage(
    file: UploadedPartnerImage,
  ): Promise<{ content: Buffer; mimeType: PartnerMediaMimeType }> {
    let metadata: sharp.Metadata;
    try {
      metadata = await sharp(file.buffer, {
        failOn: "error",
        limitInputPixels: 16_000_000,
        sequentialRead: true,
      }).metadata();
    } catch (error) {
      if (error instanceof Error) {
        throw new BadRequestException("Uploaded file is not a valid image.");
      }
      throw error;
    }

    const formatToMime: Record<string, PartnerMediaMimeType> = {
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
    };
    const mimeType = metadata.format
      ? formatToMime[metadata.format]
      : undefined;
    if (!mimeType || file.mimetype !== mimeType) {
      throw new BadRequestException(
        "Only JPEG, PNG, or WebP images with a matching content type are accepted.",
      );
    }

    let content: Buffer;
    try {
      const pipeline = sharp(file.buffer, {
        failOn: "error",
        limitInputPixels: 16_000_000,
        sequentialRead: true,
      }).rotate();
      switch (mimeType) {
        case "image/jpeg":
          content = await pipeline.jpeg({ quality: 90 }).toBuffer();
          break;
        case "image/png":
          content = await pipeline.png({ compressionLevel: 9 }).toBuffer();
          break;
        case "image/webp":
          content = await pipeline.webp({ quality: 90 }).toBuffer();
          break;
        default:
          throw new BadRequestException("Unsupported image format.");
      }
    } catch (error) {
      if (error instanceof Error) {
        throw new BadRequestException("Uploaded image could not be decoded.");
      }
      throw error;
    }
    if (content.byteLength > PARTNER_MEDIA_MAX_BYTES) {
      throw new BadRequestException(
        `Processed image must be no larger than ${PARTNER_MEDIA_MAX_BYTES} bytes.`,
      );
    }
    return { content, mimeType };
  }

  private async ensureStoredFile(
    id: string,
    databaseMime: "JPEG" | "PNG" | "WEBP",
    content: Buffer,
    digest: string,
  ): Promise<void> {
    const mimeType = DATABASE_TO_MIME[databaseMime];
    try {
      const existing = await this.store.read(id, mimeType);
      if (sha256(existing) !== digest) {
        throw new InternalServerErrorException(
          "Stored partner media failed integrity validation.",
        );
      }
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        await this.store.write(id, mimeType, content);
        return;
      }
      throw error;
    }
  }

  private toResponse(
    id: string,
    databaseMime: "JPEG" | "PNG" | "WEBP",
    sizeBytes: number,
    createdAt: Date,
  ): PartnerMediaAsset {
    return {
      id,
      mimeType: DATABASE_TO_MIME[databaseMime],
      sizeBytes,
      url: `/media/${id}`,
      createdAt: createdAt.toISOString(),
    };
  }
}
