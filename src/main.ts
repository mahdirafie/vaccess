import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import { MikroORM, RequestContext } from '@mikro-orm/postgresql';
import { NextFunction, Request } from 'express';
import { GlobalExceptionFilter } from './common/exceptions/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import cookieParser from 'cookie-parser';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { getSwaggerConfig } from './config/swagger.config';

async function bootstrap() {
  const logger = new Logger('app');

  const app = await NestFactory.create(AppModule);

  const orm = app.get(MikroORM);
  app.use((_req: Request, _res: Response, next: NextFunction) =>
    RequestContext.create(orm.em, next),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true
    })
  )

  const config = app.get(ConfigService);

  app.setGlobalPrefix(config.getOrThrow<string>('app.apiPrefix'), {
    exclude: [{
      path: '',
      method: RequestMethod.GET
    }],
  });

  getSwaggerConfig(app);

  const APP_PORT = config.getOrThrow<number>('app.port') ?? 4000;

  await app.listen(APP_PORT, '0.0.0.0', () => {
    logger.log(`Application is * running on: http://localhost:${APP_PORT}`);
    logger.log(`Swagger documentation: http://localhost:${APP_PORT}/docs`);
  });
}
bootstrap();
