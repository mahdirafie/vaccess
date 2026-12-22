import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Manager } from './entities/manager.entity';
import { ManagerService } from './manager.service';
import { ManagerController } from './manager.controller';
import { ManagerRepository } from './manager.repository';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [MikroOrmModule.forFeature([Manager]), AuthModule],
  controllers: [ManagerController],
  providers: [ManagerRepository, ManagerService],
})
export class ManagerModule {}
