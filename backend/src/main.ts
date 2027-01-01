import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ClassSerializerInterceptor, Logger, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import * as Sentry from '@sentry/node';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { RateLimitGuard } from './common/guards/rate-limit.guard';
import { securityHeaders } from './common/security-headers.middleware';
import { liveMetricsMiddleware } from './admin/live-metrics';
import compression from 'compression';
import { jwtSecretProblem } from './auth/session';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true }); // WhatsApp signatures need the raw bytes

  // A weak or missing signing secret lets anyone forge a session. Warn loudly for now; refusing to
  // start is the next step once the production value is confirmed (audit SQ-006).
  const secretProblem = jwtSecretProblem();
  if (secretProblem && process.env.NODE_ENV === 'production') {
    new Logger('Security').error(`${secretProblem}. Set a random JWT_SECRET of 32+ characters.`);
  }

  // nginx sits in front of the API and sets X-Forwarded-For, so trust one proxy hop.
  // Without this, every request is counted against nginx's address.
  app.set('trust proxy', 1);

  // Hide the framework banner and send baseline security headers (before static files, so /uploads gets them).
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(liveMetricsMiddleware); // in-memory counters for the admin Live page

  // gzip/brotli-free compression of API responses (JSON lists shrink ~80%); tiny bodies are skipped.
  app.use(compression({ threshold: 1024 }));

  // Compressed listing photos written by ImageUploadService.saveImages. Names are unique per
  // upload, so browsers and the CDN may keep them for a year.
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads', maxAge: '365d', immutable: true });

  // Sentry initialization (optional if SENTRY_DSN is set)
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      // Tracing every request is costly; sample 10% unless SENTRY_TRACES_SAMPLE_RATE says otherwise.
      tracesSampleRate: Math.min(Math.max(Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1) || 0, 0), 1),
    });
    // Sentry 8+: request isolation is automatic; this adds the Express error handler.
    Sentry.setupExpressErrorHandler(app.getHttpAdapter().getInstance());
  }

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global filters, interceptors, guards
  app.useGlobalFilters(new HttpExceptionFilter());
  // ClassSerializerInterceptor applies @Exclude on entities (e.g. User.passwordHash, email, phone)
  // to every HTTP response, including entities nested inside plain wrapper objects.
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)), new LoggingInterceptor());
  app.useGlobalGuards(new RateLimitGuard());

  // CORS
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3006',
      'http://localhost:3007',
      'http://localhost:3008',
      'http://localhost:3009',
      'https://suqly.com',
      'https://www.suqly.com',
      // Admin panel on its own host.
      'https://admin.suqly.com',
      ...(process.env.ADMIN_ORIGIN ? [process.env.ADMIN_ORIGIN] : []),
    ],
    credentials: true,
  });

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Suqly API')
    .setDescription('Suqly UAE Marketplace API - Find available local listings, understand what is verified, complete with confidence')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const PORT = process.env.PORT || 3001;
  // On SIGTERM (docker stop, deploys) let services finish, e.g. write pending traffic counts.
  app.enableShutdownHooks();
  await app.listen(PORT);
  console.log(`🚀 Suqly API running on http://localhost:${PORT}`);
  console.log(`📚 Swagger docs at http://localhost:${PORT}/api/docs`);
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap application', err);
  process.exit(1);
});
