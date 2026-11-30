import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  AccessTokenGuard,
  PermissionGuard,
  RequirePermission,
  type AuthenticatedRequest,
} from '@kgpay/auth-guard';
import { CustomerCatalogService } from './customer-catalog.service';

@ApiTags('Customer catalogs')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, PermissionGuard)
@Controller('customer-catalogs')
export class CustomerCatalogController {
  constructor(private readonly catalogs: CustomerCatalogService) {}

  @Get('versions')
  @RequirePermission('customer.catalog.read')
  @ApiOperation({ summary: 'List immutable customer catalog versions' })
  list() {
    return this.catalogs.listVersions();
  }

  @Get('versions/:versionId')
  @RequirePermission('customer.catalog.read')
  @ApiOperation({ summary: 'Read a customer catalog version' })
  get(@Param('versionId') versionId: string) {
    return this.catalogs.getVersion(versionId);
  }

  @Post('drafts')
  @RequirePermission('customer.catalog.manage')
  @ApiOperation({ summary: 'Create a draft from the latest catalog version' })
  createDraft(@Req() request: AuthenticatedRequest) {
    return this.catalogs.createDraft(request.auth);
  }

  @Put('drafts/:versionId')
  @RequirePermission('customer.catalog.manage')
  @ApiOperation({
    summary: 'Replace a draft catalog with bounded typed definitions',
  })
  updateDraft(@Param('versionId') versionId: string, @Body() body: unknown) {
    if (
      !isRecord(body) ||
      !Array.isArray(body.formFields) ||
      !Array.isArray(body.documentRequirements) ||
      !Array.isArray(body.rejectionReasons)
    ) {
      throw new BadRequestException(
        'formFields, documentRequirements and rejectionReasons are required arrays.',
      );
    }
    return this.catalogs.updateDraft(versionId, {
      formFields: body.formFields,
      documentRequirements: body.documentRequirements,
      rejectionReasons: body.rejectionReasons,
    });
  }

  @Post('drafts/:versionId/publish')
  @RequirePermission('customer.catalog.publish')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({ summary: 'Publish an immutable catalog version' })
  publish(
    @Param('versionId') versionId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
  ) {
    return this.catalogs.publish(versionId, request.auth, stepUp);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
