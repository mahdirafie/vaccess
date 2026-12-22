import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Building } from './entities/building.entity';
import { Province } from './entities/province.entity';
import { City } from './entities/city.entity';
import { BuildingService } from './building.service';
import { BuildingController } from './building.controller';
import { BuildingLocationController } from './building-location.controller';
import { BuildingLocationService } from './building-location.service';
import { BuildingRepository } from './building.repository';
import { ProvinceRepository } from './province.repository';
import { CityRepository } from './city.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';
import { UnitController } from './unit.controller';
import { Unit } from './entities/unit.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Building, Province, City, Unit])],
  controllers: [BuildingController, BuildingLocationController, UnitController],
  providers: [
    BuildingRepository,
    ProvinceRepository,
    CityRepository,
    BuildingService,
    BuildingLocationService,
    AuthCookieService,
  ],
  exports: [CityRepository, ProvinceRepository],
})
export class BuildingModule {}
