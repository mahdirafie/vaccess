import { Controller, Get, Headers, Query } from '@nestjs/common';
import { BuildingService } from '../providers/building.service';
import { PersonListQueryDto } from '../dto/users-list-query.dto';

@Controller('user')
export class BuildingController {
  constructor(private readonly buildingService: BuildingService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.buildingService.findAll(filters);
  }

  @Get('units')
  findUnitsByBuildingId(@Headers('xbuilding_id') buildingId: string) {
    return this.buildingService.findUnitsByBuildingId(buildingId);
  }

  // ONE API TO REGISTER A BUILDING

  // ONE API TO REGISTER BUILDING AN MANAGER

  // ONE API TO GET THE MANAGER AND BUILDING INFORMATION

  // ONE API TO GET ALL THE BUILDINGS FOR ADMIN (ADMIN GUARD)

  // ONE API TO EDIT INFROMATION OF A BUILDING BY (MANAGER AND ADMIN) // separate apis

  // ONE API TO GET ONE BUIDLING FOR (MANAGER AND ADMIN) // separate apis

  // ONE API TO REMOVE A BUILDING BY (ADMIN) // separate apis (HARD DELETE)
}
