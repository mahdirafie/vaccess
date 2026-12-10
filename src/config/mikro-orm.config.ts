import 'dotenv/config';
import { defineConfig } from '@mikro-orm/core';
import { Migrator } from '@mikro-orm/migrations';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { ConfigService } from '@nestjs/config';
import type { MikroOrmModuleAsyncOptions } from '@mikro-orm/nestjs';

const ormConfig = defineConfig({
  entities: ['dist/**/*.entity.js'],
  entitiesTs: ['src/**/*.entity.ts'],
  driver: PostgreSqlDriver,
  extensions: [Migrator],
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  dbName: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ensureDatabase: true,
  migrations: {
    path: './dist/database/migrations',
    pathTs: './src/database/migrations',
  },
});

export const mikroOrmConfig: MikroOrmModuleAsyncOptions = {
  driver: PostgreSqlDriver,
  inject: [ConfigService],

  useFactory: (configService: ConfigService) => {
    return {
      ...ormConfig,
      host: configService.get<string>('DB_HOST'),
      port: Number(configService.get<string>('DB_PORT')),
      dbName: configService.get<string>('DB_NAME'),
      user: configService.get<string>('DB_USER'),
      password: configService.get<string>('DB_PASSWORD'),
      ensureDatabase: true,

      // RequestContext is created explicitly in main.ts.
      registerRequestContext: false,
    };
  },
};

export default ormConfig;
