import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import {
  IdentityEventValidationError,
  parseIdentityEvent,
  type IdentityEvent,
} from '@kgpay/contracts';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { IdentityEventsService } from '../customer/identity-events.service';
import { verifyEventSignature } from '../security/event-signature';

@Controller('internal/events')
@ApiTags('Internal events')
export class InternalEventsController {
  constructor(
    private readonly identityEvents: IdentityEventsService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Receive a signed identity event',
    description:
      'Server-to-server endpoint. Signs the raw request body with HMAC-SHA-256; it must not receive the HMAC key from a browser.',
  })
  @ApiHeader({
    name: 'X-KGPay-Timestamp',
    required: true,
    description: 'Unix timestamp in seconds included in the HMAC input.',
  })
  @ApiHeader({
    name: 'X-KGPay-Signature',
    required: true,
    description:
      'HMAC-SHA-256 of `<timestamp>.<raw body>`, formatted as `sha256=<hex>`.',
  })
  @ApiBody({
    description:
      'Version 1 identity event. The server validates the selected payload against the shared event contract.',
    schema: {
      oneOf: [
        {
          type: 'object',
          additionalProperties: false,
          required: [
            'eventId',
            'type',
            'version',
            'occurredAt',
            'producer',
            'aggregateType',
            'aggregateId',
            'sequence',
            'correlationId',
            'payload',
          ],
          properties: {
            eventId: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['IdentityRegistered'] },
            version: { type: 'integer', enum: [1] },
            occurredAt: { type: 'string', format: 'date-time' },
            producer: { type: 'string', enum: ['auth-service'] },
            aggregateType: { type: 'string', enum: ['Identity'] },
            aggregateId: { type: 'string', format: 'uuid' },
            sequence: { type: 'integer', minimum: 1 },
            correlationId: { type: 'string', minLength: 1, maxLength: 128 },
            payload: {
              type: 'object',
              additionalProperties: false,
              required: [
                'identityId',
                'subjectType',
                'email',
                'phone',
                'preferredLocale',
              ],
              properties: {
                identityId: { type: 'string', format: 'uuid' },
                subjectType: { type: 'string', enum: ['CUSTOMER'] },
                email: { type: 'string', format: 'email', maxLength: 254 },
                phone: {
                  type: 'string',
                  minLength: 3,
                  maxLength: 32,
                  pattern: '^\\+?[0-9 ()./-]+$',
                },
                preferredLocale: { type: 'string', enum: ['fr', 'en'] },
              },
            },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: [
            'eventId',
            'type',
            'version',
            'occurredAt',
            'producer',
            'aggregateType',
            'aggregateId',
            'sequence',
            'correlationId',
            'payload',
          ],
          properties: {
            eventId: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['IdentityContactChanged'] },
            version: { type: 'integer', enum: [1] },
            occurredAt: { type: 'string', format: 'date-time' },
            producer: { type: 'string', enum: ['auth-service'] },
            aggregateType: { type: 'string', enum: ['Identity'] },
            aggregateId: { type: 'string', format: 'uuid' },
            sequence: { type: 'integer', minimum: 1 },
            correlationId: { type: 'string', minLength: 1, maxLength: 128 },
            payload: {
              type: 'object',
              additionalProperties: false,
              required: ['identityId', 'subjectType'],
              anyOf: [{ required: ['email'] }, { required: ['phone'] }],
              properties: {
                identityId: { type: 'string', format: 'uuid' },
                subjectType: { type: 'string', enum: ['CUSTOMER'] },
                email: { type: 'string', format: 'email', maxLength: 254 },
                phone: {
                  type: 'string',
                  minLength: 3,
                  maxLength: 32,
                  pattern: '^\\+?[0-9 ()./-]+$',
                },
              },
            },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: [
            'eventId',
            'type',
            'version',
            'occurredAt',
            'producer',
            'aggregateType',
            'aggregateId',
            'sequence',
            'correlationId',
            'payload',
          ],
          properties: {
            eventId: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['IdentityLocaleChanged'] },
            version: { type: 'integer', enum: [1] },
            occurredAt: { type: 'string', format: 'date-time' },
            producer: { type: 'string', enum: ['auth-service'] },
            aggregateType: { type: 'string', enum: ['Identity'] },
            aggregateId: { type: 'string', format: 'uuid' },
            sequence: { type: 'integer', minimum: 1 },
            correlationId: { type: 'string', minLength: 1, maxLength: 128 },
            payload: {
              type: 'object',
              additionalProperties: false,
              required: ['identityId', 'subjectType', 'preferredLocale'],
              properties: {
                identityId: { type: 'string', format: 'uuid' },
                subjectType: { type: 'string', enum: ['CUSTOMER'] },
                preferredLocale: { type: 'string', enum: ['fr', 'en'] },
              },
            },
          },
        },
        {
          type: 'object',
          additionalProperties: false,
          required: [
            'eventId',
            'type',
            'version',
            'occurredAt',
            'producer',
            'aggregateType',
            'aggregateId',
            'sequence',
            'correlationId',
            'payload',
          ],
          properties: {
            eventId: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['IdentityDisabled'] },
            version: { type: 'integer', enum: [1] },
            occurredAt: { type: 'string', format: 'date-time' },
            producer: { type: 'string', enum: ['auth-service'] },
            aggregateType: { type: 'string', enum: ['Identity'] },
            aggregateId: { type: 'string', format: 'uuid' },
            sequence: { type: 'integer', minimum: 1 },
            correlationId: { type: 'string', minLength: 1, maxLength: 128 },
            payload: {
              type: 'object',
              additionalProperties: false,
              required: ['identityId', 'subjectType', 'occurredAt'],
              properties: {
                identityId: { type: 'string', format: 'uuid' },
                subjectType: { type: 'string', enum: ['CUSTOMER', 'STAFF'] },
                changedBy: { type: 'string', format: 'uuid' },
                reason: { type: 'string', maxLength: 256 },
                occurredAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      ],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Event processed or already received.',
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['processed', 'duplicate'] },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Event payload is invalid or unsupported.',
  })
  @ApiResponse({
    status: 401,
    description:
      'Signature is missing, invalid, or outside the allowed time window.',
  })
  async receive(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-kgpay-timestamp') timestamp: string | undefined,
    @Headers('x-kgpay-signature') signature: string | undefined,
  ): Promise<{ status: 'processed' | 'duplicate' }> {
    verifyEventSignature(
      request.rawBody,
      timestamp,
      signature,
      this.config.eventHmacSecret,
      this.config.eventSignatureToleranceSeconds,
    );
    if (!request.rawBody) {
      throw new UnauthorizedException('Invalid service event signature.');
    }

    let event: IdentityEvent;
    try {
      event = parseIdentityEvent(JSON.parse(request.rawBody.toString('utf8')));
    } catch (error) {
      if (
        error instanceof IdentityEventValidationError ||
        error instanceof SyntaxError
      ) {
        throw new BadRequestException('Invalid identity event payload.');
      }
      throw error;
    }
    return { status: await this.identityEvents.process(event) };
  }
}
