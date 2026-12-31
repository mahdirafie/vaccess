import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from './modules/user/user.module';
import { envValidationSchema } from './config/env.validation';
import { appConfig } from './config/app.config';
import { mikroOrmConfig } from './config/mikro-orm.config';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AuthModule } from './modules/auth/auth.module';
import { UtilModule } from './modules/util/util.module';
import { NotificationModule } from './modules/notification/notification.module';
import { jwtConfig } from './config/jwt.config';
import { ManagerModule } from './modules/manager/manager.module';
import { ResidentModule } from './modules/resident/resident.module';
import { AdminModule } from './modules/admin/admin.module';
import { BuildingModule } from './modules/building/building.module';
import { AccessControlModule } from './modules/access_control/access_control.module';
import { AccessUnitController } from './modules/access_control/access_unit.controller';
import { ExpenseModule } from './modules/expense/expense.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
      load: [appConfig],
      validationOptions: {
        libraryOptions: {
          abortEarly: true,
        },
      },
    }),
    JwtModule.registerAsync({
      ...jwtConfig,
      global: true,
    }),
    MikroOrmModule.forRootAsync(mikroOrmConfig),
    UserModule,
    AuthModule,
    UtilModule,
    NotificationModule,
    ManagerModule,
    ResidentModule,
    AdminModule,
    BuildingModule,
    AccessControlModule,
    ExpenseModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
