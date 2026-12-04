// src/openapi.ts
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('RetroBid API')
    .setDescription(
      'RetroBid is a NestJS recap project: an auction API for reselling used retro technology, such as consoles, synthesizers, and cameras.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearerAuth')
    .build();
  return SwaggerModule.createDocument(app, config);
}
