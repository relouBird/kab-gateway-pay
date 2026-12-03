import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NextFunction, Request, Response } from "express";
import { createCorsOptions } from "@kgpay/runtime";
import { AppModule } from "./app.module";
import { loadEnvironment } from "./config/environment";
import { readPartnerConfig } from "./config/partner.config";

async function bootstrap(): Promise<void> {
  loadEnvironment();
  const config = readPartnerConfig(process.env);
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
  app.enableCors(createCorsOptions(process.env));
  const swaggerConfig = new DocumentBuilder()
    .setTitle("KG Pay Partner API")
    .setDescription(
      "CDC-03 catalogue API. Internal snapshots and domain events use HMAC signatures.",
    )
    .setVersion("0.1.0")
    .addBearerAuth()
    .build();
  if (config.nodeEnv !== "production") {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("docs", app, document);
  }
  app.enableShutdownHooks();
  await app.listen(config.port);
}

void bootstrap();
