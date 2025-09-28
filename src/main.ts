import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import type { EnvironmentVariables } from './config/environment.types';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hitachi Partner API')
    .setDescription('API documentation for partner data services.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const configService =
    app.get<ConfigService<EnvironmentVariables>>(ConfigService);
  const portValue = configService.get<number>('PORT');
  const port =
    typeof portValue === 'number' ? portValue : Number(portValue ?? 3000);
  await app.listen(port);
}
void bootstrap();
