import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CUSTOMER_CONFIG } from './config/customer.config';
import { IdentityEventsService } from './customer/identity-events.service';
import { InternalEventsController } from './events/internal-events.controller';
import { HealthController } from './health/health.controller';

describe('customer-service OpenAPI document', () => {
  it('documents health and signed event reception outside production', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController, InternalEventsController],
      providers: [
        {
          provide: IdentityEventsService,
          useValue: { process: async () => 'processed' },
        },
        {
          provide: CUSTOMER_CONFIG,
          useValue: {
            eventHmacSecret: Buffer.alloc(32),
            eventSignatureToleranceSeconds: 300,
          },
        },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();

    try {
      await app.init();
      const document = SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle('KG Pay Customer API')
          .setVersion('0.1.0')
          .build(),
      );
      const receiveOperation = document.paths['/internal/events']?.post;

      expect(document.paths['/health']?.get?.responses).toHaveProperty('200');
      expect(receiveOperation?.parameters).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            in: 'header',
            name: 'X-KGPay-Timestamp',
            required: true,
          }),
          expect.objectContaining({
            in: 'header',
            name: 'X-KGPay-Signature',
            required: true,
          }),
        ]),
      );
      expect(receiveOperation?.requestBody).toMatchObject({
        content: {
          'application/json': {
            schema: {
              oneOf: expect.arrayContaining([
                expect.objectContaining({
                  properties: expect.objectContaining({
                    type: { type: 'string', enum: ['IdentityRegistered'] },
                  }),
                }),
                expect.objectContaining({
                  properties: expect.objectContaining({
                    type: { type: 'string', enum: ['IdentityContactChanged'] },
                  }),
                }),
                expect.objectContaining({
                  properties: expect.objectContaining({
                    type: { type: 'string', enum: ['IdentityLocaleChanged'] },
                  }),
                }),
              ]),
            },
          },
        },
      });
      expect(receiveOperation?.responses).toHaveProperty('200');
      expect(receiveOperation?.responses).toHaveProperty('400');
      expect(receiveOperation?.responses).toHaveProperty('401');
    } finally {
      await app.close();
    }
  });
});
