import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { json, NextFunction, Request, Response, urlencoded } from 'express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { AuthService } from './auth/auth.service';
import { SESSION_COOKIE } from './auth/roles';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.setGlobalPrefix('api/v1');
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: false, limit: '1mb' }));
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/v1/admin') || req.path.startsWith('/api/v1/auth') || req.path.startsWith('/api/docs')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  if (process.env.SWAGGER_ENABLED === 'true') {
    const auth = app.get(AuthService);
    app.use('/api/docs', async (req: Request, res: Response, next: NextFunction) => {
      const user = await auth.resolve(req.cookies?.[SESSION_COOKIE]);
      if (!user) {
        res.status(401).json({ error: 'يلزم تسجيل الدخول لعرض توثيق الواجهة.' });
        return;
      }
      next();
    });
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('EgyAus API').setVersion('1.0').addCookieAuth(SESSION_COOKIE).build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(Number(process.env.PORT || 3001), '0.0.0.0');
}

bootstrap();
