import {
  Body,
  Delete,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
  BadRequestException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiQuery,
  ApiConsumes,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  AccessTokenGuard,
  PermissionGuard,
  RequirePermission,
  type AuthenticatedRequest,
} from '@kgpay/auth-guard';
import { randomUUID } from 'node:crypto';
import {
  CustomerLifecycleService,
  type UploadedDocumentFile,
} from './customer-lifecycle.service';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, PermissionGuard)
@Controller('customers')
export class CustomerController {
  constructor(private readonly customers: CustomerLifecycleService) {}

  @Get('me')
  @RequirePermission('customer.self.read')
  @ApiOperation({ summary: 'Read the authenticated customer summary' })
  getMe(@Req() request: AuthenticatedRequest) {
    return this.customers.getMe(request.auth.identityId);
  }

  @Post('me/file/documents')
  @RequirePermission('customer.self.write')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['requirementCode', 'file'],
      properties: {
        requirementCode: { type: 'string' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Upload a synthetic document into development-only private storage',
  })
  @ApiResponse({
    status: 503,
    description:
      'Uploads are disabled outside the explicitly enabled development/test path.',
  })
  uploadDocument(
    @Req() request: AuthenticatedRequest,
    @Body('requirementCode') requirementCode: string,
    @UploadedFile() file: UploadedDocumentFile | undefined,
  ) {
    if (typeof requirementCode !== 'string') {
      throw new BadRequestException('requirementCode is required.');
    }
    return this.customers.uploadDocument(
      request.auth.identityId,
      requirementCode,
      file,
    );
  }

  @Delete('me/file/documents/:documentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission('customer.self.write')
  @ApiOperation({
    summary: 'Logically remove a document from a draft customer file',
  })
  deleteDraftDocument(
    @Req() request: AuthenticatedRequest,
    @Param('documentId') documentId: string,
  ): Promise<void> {
    return this.customers.deleteDraftDocument(
      request.auth.identityId,
      documentId,
    );
  }

  @Get('me/file/documents/:documentId/content')
  @RequirePermission('customer.self.read')
  @ApiOperation({ summary: 'Read one of the customer’s own document versions' })
  async getMyDocumentContent(
    @Req() request: AuthenticatedRequest,
    @Param('documentId') documentId: string,
    @Res() response: Response,
  ): Promise<void> {
    const document = await this.customers.getMyDocumentContent(
      request.auth.identityId,
      documentId,
    );
    sendDocument(response, document);
  }

  @Get('me/file')
  @RequirePermission('customer.self.read')
  @ApiOperation({ summary: 'Read the current customer file' })
  getMyFile(@Req() request: AuthenticatedRequest) {
    return this.customers.getMyFile(request.auth.identityId);
  }

  @Put('me/file')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('customer.self.write')
  @ApiOperation({
    summary:
      'Ensure and return the authenticated customer’s current file and pinned catalog',
  })
  ensureMyFile(@Req() request: AuthenticatedRequest) {
    return this.customers.ensureMyFile(request.auth.identityId);
  }

  @Get('files/:fileId/documents/:documentId/content')
  @RequirePermission('customer.document.read')
  @ApiOperation({
    summary: 'Read a protected staff document version and audit its access',
  })
  async getStaffDocumentContent(
    @Param('fileId') fileId: string,
    @Param('documentId') documentId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const document = await this.customers.getStaffDocumentContent(
      fileId,
      documentId,
      undefined,
      request.auth,
      safeCorrelationId(correlationId),
    );
    sendDocument(response, document);
  }

  @Get('files/:fileId/documents/:documentId/versions/:version/content')
  @RequirePermission('customer.document.read')
  @ApiOperation({
    summary: 'Read and audit a historical protected staff document version',
  })
  async getStaffDocumentVersion(
    @Param('fileId') fileId: string,
    @Param('documentId') documentId: string,
    @Param('version') version: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const versionNumber = Number(version);
    if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) {
      throw new BadRequestException(
        'Document version must be a positive integer.',
      );
    }
    const document = await this.customers.getStaffDocumentContent(
      fileId,
      documentId,
      versionNumber,
      request.auth,
      safeCorrelationId(correlationId),
    );
    sendDocument(response, document);
  }

  @Get('me/file/profile')
  @RequirePermission('customer.self.read')
  @ApiOperation({ summary: 'Read the current customer profile' })
  async getProfile(@Req() request: AuthenticatedRequest) {
    const file = await this.customers.getMyFile(request.auth.identityId);
    return { profile: file.profile, profileVersion: file.profileVersion };
  }

  @Put('me/file/profile')
  @RequirePermission('customer.self.write')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['expectedVersion', 'values'],
      properties: {
        expectedVersion: { type: 'integer', minimum: 0 },
        values: { type: 'object', additionalProperties: true },
      },
    },
  })
  @ApiOperation({
    summary: 'Update the encrypted profile using optimistic concurrency',
  })
  updateProfile(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.customers.updateProfile(request.auth.identityId, body);
  }

  @Post('me/file/submit')
  @RequirePermission('customer.self.write')
  @ApiOperation({ summary: 'Submit the current file for completeness review' })
  submit(
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId: string | undefined,
  ) {
    return this.customers.submit(
      request.auth.identityId,
      safeCorrelationId(correlationId),
    );
  }

  @Get('me/file/timeline')
  @RequirePermission('customer.self.read')
  @ApiOperation({ summary: 'Read customer-visible file history' })
  getMyTimeline(@Req() request: AuthenticatedRequest) {
    return this.customers.getMyTimeline(request.auth.identityId);
  }

  @Post('me/file/reapply')
  @RequirePermission('customer.self.write')
  @ApiOperation({ summary: 'Create a linked application after rejection' })
  reapply(@Req() request: AuthenticatedRequest) {
    return this.customers.reapply(request.auth.identityId);
  }

  @Get('files')
  @RequirePermission('customer.file.read')
  @ApiOperation({ summary: 'List customer files for staff review' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'assignedTo', required: false, format: 'uuid' })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Exact customer e-mail address or customer/file UUID.',
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    description: 'File UUID returned by nextCursor.',
  })
  @ApiQuery({ name: 'limit', required: false, minimum: 1, maximum: 100 })
  listFiles(
    @Query('status') status?: string,
    @Query('assignedTo') assignedTo?: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
    @Query('search') search?: string,
  ) {
    const numericLimit = limit === undefined ? undefined : Number(limit);
    if (
      numericLimit !== undefined &&
      (!Number.isSafeInteger(numericLimit) || numericLimit < 1)
    ) {
      throw new BadRequestException('limit must be a positive integer.');
    }
    return this.customers.listFiles({
      status,
      assignedTo,
      limit: numericLimit,
      cursor,
      search,
    });
  }

  @Get('files/:fileId')
  @RequirePermission('customer.file.read')
  @ApiOperation({ summary: 'Read a staff customer-file view' })
  getStaffFile(@Param('fileId') fileId: string) {
    return this.customers.getStaffFile(fileId);
  }

  @Post('files/:fileId/assign')
  @RequirePermission('customer.file.assign')
  @ApiOperation({ summary: 'Assign a file to the authenticated staff member' })
  assign(
    @Param('fileId') fileId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customers.assignToSelf(fileId, request.auth);
  }

  @Post('files/:fileId/comments')
  @RequirePermission('customer.file.comment')
  @ApiOperation({ summary: 'Add a staff-only internal note' })
  addComment(
    @Param('fileId') fileId: string,
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    return this.customers.addInternalComment(
      fileId,
      request.auth,
      readStringProperty(body, 'body'),
    );
  }

  @Post('files/:fileId/request-complement')
  @RequirePermission('customer.file.request-complement')
  @ApiOperation({ summary: 'Request specified customer-file complements' })
  requestComplement(
    @Param('fileId') fileId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    if (!isRecord(body) || !Array.isArray(body.items)) {
      throw new BadRequestException('items and message are required.');
    }
    return this.customers.requestComplement(
      fileId,
      request.auth,
      {
        items: body.items as string[],
        message: readStringProperty(body, 'message'),
      },
      safeCorrelationId(correlationId),
    );
  }

  @Post('files/:fileId/validate')
  @RequirePermission('customer.file.validate')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Validate a reviewed file with step-up proof' })
  validateFile(
    @Param('fileId') fileId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
  ) {
    return this.customers.validateFile(
      fileId,
      request.auth,
      stepUp,
      safeCorrelationId(correlationId),
    );
  }

  @Post('files/:fileId/reject')
  @RequirePermission('customer.file.reject')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Reject a reviewed file with a catalog reason' })
  rejectFile(
    @Param('fileId') fileId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    if (!isRecord(body) || typeof body.reasonCode !== 'string') {
      throw new BadRequestException('reasonCode is required.');
    }
    return this.customers.rejectFile(
      fileId,
      request.auth,
      stepUp,
      safeCorrelationId(correlationId),
      {
        reasonCode: body.reasonCode,
        ...(typeof body.detail === 'string' ? { detail: body.detail } : {}),
      },
    );
  }

  @Post(':customerId/suspend')
  @RequirePermission('customer.account.suspend')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Suspend a validated customer' })
  suspend(
    @Param('customerId') customerId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    return this.changeAccount(
      customerId,
      request,
      stepUp,
      correlationId,
      'suspend',
      body,
    );
  }

  @Post(':customerId/reactivate')
  @RequirePermission('customer.account.reactivate')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Reactivate a suspended customer' })
  reactivate(
    @Param('customerId') customerId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    return this.changeAccount(
      customerId,
      request,
      stepUp,
      correlationId,
      'reactivate',
      body,
    );
  }

  @Post(':customerId/close')
  @RequirePermission('customer.account.close')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Close a customer subject to eligibility checks' })
  close(
    @Param('customerId') customerId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    return this.changeAccount(
      customerId,
      request,
      stepUp,
      correlationId,
      'close',
      body,
    );
  }

  private changeAccount(
    customerId: string,
    request: AuthenticatedRequest,
    stepUp: string | undefined,
    correlationId: string | undefined,
    action: 'suspend' | 'reactivate' | 'close',
    body: unknown,
  ) {
    return this.customers.changeAccountStatus(
      customerId,
      request.auth,
      stepUp,
      safeCorrelationId(correlationId),
      action,
      readOptionalStringProperty(body, 'reason'),
    );
  }
}

function safeCorrelationId(value: string | undefined): string {
  const correlationId = value?.trim();
  return correlationId && correlationId.length <= 128
    ? correlationId
    : randomUUID();
}

function readStringProperty(value: unknown, key: string): string {
  if (!isRecord(value) || typeof value[key] !== 'string') {
    throw new BadRequestException(`${key} is required.`);
  }
  return value[key];
}

function readOptionalStringProperty(
  value: unknown,
  key: string,
): string | undefined {
  if (!isRecord(value) || value[key] === undefined) {
    return undefined;
  }
  if (typeof value[key] !== 'string') {
    throw new BadRequestException(`${key} must be a string.`);
  }
  return value[key];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sendDocument(
  response: Response,
  document: { content: Buffer; mimeType: string; filename: string },
): void {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Type', document.mimeType);
  response.setHeader(
    'Content-Disposition',
    `inline; filename="${document.filename}"; filename*=UTF-8''${encodeURIComponent(document.filename)}`,
  );
  response.status(HttpStatus.OK).send(document.content);
}
