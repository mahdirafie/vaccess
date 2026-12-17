import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Building } from './entities/building.entity';
import { BuildingService } from './building.service';
import { BuildingController } from './building.controller';
import { BuildingRepository } from './building.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';

@Module({
  imports: [MikroOrmModule.forFeature([Building])],
  controllers: [BuildingController],
  providers: [BuildingRepository, BuildingService, AuthCookieService],
})
export class BuildingModule {}
