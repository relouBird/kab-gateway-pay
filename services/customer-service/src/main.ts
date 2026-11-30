import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { loadEnvironment } from './config/environment';
import { readCustomerConfig } from './config/customer.config';
import { createCustomerCorsOptions } from './config/cors-options';

async function bootstrap(): Promise<void> {
  loadEnvironment();
  const config = readCustomerConfig(process.env);
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.enableCors(createCustomerCorsOptions(config.corsOrigins));
  const swaggerConfig = new DocumentBuilder()
    .setTitle('KG Pay Customer API')
    .setDescription(
      'CDC-02 customer lifecycle API. Internal identity events are authenticated with HMAC.',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  if (config.nodeEnv !== 'production') {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }
  app.enableShutdownHooks();
  await app.listen(config.port);
}

void bootstrap();
