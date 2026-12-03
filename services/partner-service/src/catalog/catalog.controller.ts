import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  AccessTokenGuard,
  PermissionGuard,
  RequirePermission,
} from "@kgpay/auth-guard";
import type { AuthenticatedRequest } from "@kgpay/auth-guard";
import {
  catalogDraftSchema,
  createCatalogDraftSchema,
  emergencySuspensionRequestSchema,
  publicationApprovalRequestSchema,
  publicationRequestSchema,
} from "@kgpay/contracts";
import * as yup from "yup";
import { CatalogService } from "./catalog.service";

@Controller("catalog")
@UseGuards(AccessTokenGuard, PermissionGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("active")
  @RequirePermission("partner.catalog.read")
  getActive() {
    return this.catalogService.getActive();
  }

  @Get("matrix")
  @RequirePermission("partner.catalog.read")
  getMatrix() {
    return this.catalogService.getMatrix();
  }

  @Get("versions")
  @RequirePermission("partner.catalog.read")
  listPublishedVersions(
    @Query("limit") limit: string | undefined,
    @Query("before") before: string | undefined,
  ) {
    return this.catalogService.listPublishedVersions(limit, before);
  }

  @Get("versions/:version")
  @RequirePermission("partner.catalog.read")
  getPublishedVersion(@Param("version", ParseIntPipe) version: number) {
    return this.catalogService.getPublishedVersion(version);
  }

  @Get("drafts")
  @RequirePermission("partner.catalog.read")
  listDrafts() {
    return this.catalogService.listDrafts();
  }

  @Post("drafts")
  @RequirePermission("partner.partner.manage", "partner.method.manage")
  async createDraft(
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(createCatalogDraftSchema, body);
    return this.catalogService.createDraft(input, request.auth.identityId);
  }

  @Get("drafts/:id")
  @RequirePermission("partner.catalog.read")
  getDraft(@Param("id", ParseUUIDPipe) id: string) {
    return this.catalogService.getDraft(id);
  }

  @Put("drafts/:id")
  @RequirePermission("partner.partner.manage", "partner.method.manage")
  async updateDraft(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(catalogDraftSchema, body);
    return this.catalogService.updateDraft(id, input, request.auth.identityId);
  }

  @Post("drafts/:id/publication-requests")
  @RequirePermission("partner.catalog.request-publication")
  async requestPublication(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(publicationRequestSchema, body);
    return this.catalogService.requestPublication(id, input, request.auth);
  }

  @Post("publication-requests/:id/approve")
  @RequirePermission("partner.catalog.approve-publication")
  async approvePublication(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(publicationApprovalRequestSchema, body);
    return this.catalogService.approvePublication(id, input, request.auth);
  }

  @Get("publication-requests")
  @RequirePermission("partner.catalog.approve-publication")
  listPublicationRequests() {
    return this.catalogService.listPublicationRequests();
  }

  @Get("history")
  @RequirePermission("partner.catalog.read")
  getHistory(
    @Query("limit") limit: string | undefined,
    @Query("before") before: string | undefined,
  ) {
    return this.catalogService.getHistory(limit, before);
  }

  @Post("partners/:code/suspend")
  @RequirePermission("partner.method.suspend")
  async suspendPartner(
    @Param("code") code: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(emergencySuspensionRequestSchema, body);
    return this.catalogService.suspendPartner(code, input, request.auth);
  }

  @Post("methods/:code/suspend")
  @RequirePermission("partner.method.suspend")
  async suspendMethod(
    @Param("code") code: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const input = await validateBody(emergencySuspensionRequestSchema, body);
    return this.catalogService.suspendMethod(code, input, request.auth);
  }
}

async function validateBody<T>(
  schema: yup.Schema<T>,
  body: unknown,
): Promise<T> {
  try {
    return await schema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      throw new BadRequestException(error.errors);
    }
    throw error;
  }
}
