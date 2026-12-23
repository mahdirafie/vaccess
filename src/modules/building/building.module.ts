import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Building } from './entities/building.entity';
import { Province } from './entities/province.entity';
import { City } from './entities/city.entity';
import { BuildingService } from './providers/building.service';
import { BuildingController } from './controllers/building.controller';
import { BuildingLocationController } from './controllers/building-location.controller';
import { BuildingLocationService } from './providers/building-location.service';
import { BuildingRepository } from './repositories/building.repository';
import { ProvinceRepository } from './repositories/province.repository';
import { CityRepository } from './repositories/city.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';
import { UnitController } from './controllers/unit.controller';
import { Unit } from './entities/unit.entity';
import { UnitService } from './providers/unit.service';

@Module({
  imports: [MikroOrmModule.forFeature([Building, Province, City, Unit])],
  controllers: [BuildingController, BuildingLocationController, UnitController],
  providers: [
    BuildingRepository,
    ProvinceRepository,
    CityRepository,
    BuildingService,
    UnitService,
    BuildingLocationService,
    AuthCookieService,
  ],
  exports: [CityRepository, ProvinceRepository],
})
export class BuildingModule {}
