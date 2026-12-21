import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Manager } from './entities/manager.entity';
import { ManagerService } from './manager.service';
import { ManagerController } from './manager.controller';
import { ManagerRepository } from './manager.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';

@Module({
  imports: [MikroOrmModule.forFeature([Manager])],
  controllers: [ManagerController],
  providers: [ManagerRepository, ManagerService, AuthCookieService],
})
export class ManagerModule {}
