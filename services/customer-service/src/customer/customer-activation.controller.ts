import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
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
import {
  customerActivationCreateSchema,
  customerActivationStatusUpdateSchema,
} from '@kgpay/contracts';
import { randomUUID } from 'node:crypto';
import { CustomerActivationService } from './customer-activation.service';

@ApiTags('Customer activations')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, PermissionGuard)
@Controller('customers')
export class CustomerActivationController {
  constructor(private readonly activations: CustomerActivationService) {}

  @Get('me/activations')
  @RequirePermission('customer.self.read')
  @ApiOperation({
    summary:
      'Read the authenticated customer’s per-method activation status and progress',
  })
  getMyActivations(@Req() request: AuthenticatedRequest) {
    return this.activations.getForIdentity(request.auth.identityId);
  }

  @Get('activation-methods')
  @RequirePermission('customer.file.read')
  @ApiOperation({
    summary: 'List active partner methods available for staff assignment',
  })
  listAvailableMethods() {
    return this.activations.listAvailableMethods();
  }

  @Get(':customerId/activations')
  @RequirePermission('customer.file.read')
  @ApiOperation({
    summary: 'Read a customer’s activation status and history view',
  })
  getCustomerActivations(@Param('customerId') customerId: string) {
    return this.activations.getForCustomer(customerId);
  }

  @Post(':customerId/activations')
  @RequirePermission('customer.activation.manage')
  @ApiOperation({
    summary: 'Start a staff-managed activation review in EN_COURS',
  })
  create(
    @Param('customerId') customerId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    const input = validateBody(
      customerActivationCreateSchema,
      body,
      'partnerCode and methodCode are required.',
    );
    return this.activations.createForCustomer(
      customerId,
      input,
      request.auth,
      safeCorrelationId(correlationId),
    );
  }

  @Patch(':customerId/activations/:activationId/status')
  @RequirePermission('customer.activation.manage')
  @ApiHeader({ name: 'X-KGPay-Step-Up', required: true })
  @ApiOperation({
    summary: 'Change a method activation state with one-use step-up proof',
  })
  updateStatus(
    @Param('customerId') customerId: string,
    @Param('activationId') activationId: string,
    @Req() request: AuthenticatedRequest,
    @Headers('x-kgpay-step-up') stepUp: string | undefined,
    @Headers('x-correlation-id') correlationId: string | undefined,
    @Body() body: unknown,
  ) {
    const input = validateBody(
      customerActivationStatusUpdateSchema,
      body,
      'status and expectedVersion are required.',
    );
    return this.activations.updateStatus(
      customerId,
      activationId,
      input,
      request.auth,
      stepUp,
      safeCorrelationId(correlationId),
    );
  }
}

function validateBody<T>(
  schema: { validateSync(value: unknown, options: object): T },
  value: unknown,
  message: string,
): T {
  try {
    return schema.validateSync(value, { abortEarly: false, strict: true });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'ValidationError'
    ) {
      throw new BadRequestException(message);
    }
    throw error;
  }
}

function safeCorrelationId(value: string | undefined): string {
  const correlationId = value?.trim();
  return correlationId && correlationId.length <= 128
    ? correlationId
    : randomUUID();
}
