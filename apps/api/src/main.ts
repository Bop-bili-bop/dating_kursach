import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import helmet from 'helmet';
import compression from 'compression';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { mkdirSync } from 'node:fs';
import { getProfilePhotosDirectory } from './modules/profiles/photo-storage';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const config = app.get(ConfigService);
  const profilePhotosDirectory = getProfilePhotosDirectory();
  app.set('trust proxy', config.get<number>('TRUST_PROXY_HOPS'));
  mkdirSync(profilePhotosDirectory, { recursive: true });
  app.useStaticAssets(profilePhotosDirectory, {
    prefix: '/media/profiles/',
  });

  app.use(helmet());
  app.use(compression());

  app.enableCors({ origin: config.getOrThrow<string>('WEB_ORIGIN') });
  app.enableShutdownHooks();

  app.setGlobalPrefix('api');

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('AstroDate API')
    .setDescription(
      'Register or log in, then paste tokens.accessToken into Authorize. ' +
        'Create a profile before uploading a photo or browsing the feed. ' +
        'Chat requires a mutual match. Socket.IO is on this same server at namespace /chat.',
    )
    .setVersion('1')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(
    config.getOrThrow<number>('PORT'),
    process.env.API_LISTEN_HOST ?? '::',
  );
}

void bootstrap();
