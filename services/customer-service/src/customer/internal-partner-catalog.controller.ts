import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBody, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import {
  PartnerEventValidationError,
  parsePartnerDomainEvent,
} from '@kgpay/contracts';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { verifyEventSignature } from '../security/event-signature';
import { PartnerCatalogProjectionService } from './partner-catalog-projection.service';

@Controller('internal/partner-catalog')
@ApiTags('Internal partner catalog')
export class InternalPartnerCatalogController {
  constructor(
    private readonly projection: PartnerCatalogProjectionService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  @Post('events')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Receive a signed partner catalog event and refresh the projection',
  })
  @ApiHeader({ name: 'X-KGPay-Timestamp', required: true })
  @ApiHeader({ name: 'X-KGPay-Signature', required: true })
  @ApiBody({
    description:
      'Partner-service event envelope. The event is validated and persisted idempotently before acknowledgement.',
    schema: { type: 'object', additionalProperties: false },
  })
  async receiveEvent(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-kgpay-timestamp') timestamp: string | undefined,
    @Headers('x-kgpay-signature') signature: string | undefined,
  ): Promise<{ status: string }> {
    const secret = this.config.partnerCatalogHmacSecret;
    if (!secret) {
      throw new ServiceUnavailableException(
        'Partner catalog synchronization is not configured.',
      );
    }
    const rawBody = request.rawBody;
    if (!rawBody) {
      throw new UnauthorizedException('Invalid partner event signature.');
    }
    verifyEventSignature(
      rawBody,
      timestamp,
      signature,
      secret,
      this.config.eventSignatureToleranceSeconds,
    );
    let value: unknown;
    try {
      value = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('Partner event body must be valid JSON.');
    }
    let event;
    try {
      event = parsePartnerDomainEvent(value);
    } catch (error) {
      if (error instanceof PartnerEventValidationError) {
        throw new BadRequestException('Partner event is invalid.');
      }
      throw error;
    }
    return { status: await this.projection.processEvent(event) };
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Synchronize the current signed partner snapshot on demand',
  })
  @ApiHeader({ name: 'X-KGPay-Timestamp', required: true })
  @ApiHeader({ name: 'X-KGPay-Signature', required: true })
  async syncSnapshot(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-kgpay-timestamp') timestamp: string | undefined,
    @Headers('x-kgpay-signature') signature: string | undefined,
  ): Promise<{ catalogVersion: number; methodCount: number }> {
    const secret = this.config.partnerCatalogHmacSecret;
    if (!secret) {
      throw new ServiceUnavailableException(
        'Partner catalog synchronization is not configured.',
      );
    }
    const rawBody = request.rawBody;
    if (!rawBody || rawBody.length !== 0) {
      throw new UnauthorizedException('Invalid catalog sync signature.');
    }
    verifyEventSignature(
      rawBody,
      timestamp,
      signature,
      secret,
      this.config.eventSignatureToleranceSeconds,
    );
    return this.projection.syncSnapshot();
  }
}
