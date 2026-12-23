import { Body, Controller, Header, Headers, Post, Query } from '@nestjs/common';
import { BuildingService } from '../providers/building.service';
import { CreateUnitDTO } from '../dto/create-unit.dto';

@Controller('unit')
export class UnitController {
  constructor(private readonly buildingService: BuildingService) { }

  // ONE API TO GET UNITS BY BUILDING ID ONLY FOR MANAGER.
  @Post('create')
  create(@Body() dto: CreateUnitDTO, @Headers('xbuilding_id') buildingId: string) {
    return this.buildingService.createUnit(dto, buildingId);
  }

  // ONE API TO DELETE A UNIT ONLY BY MANAGER.

  // ONE API TO UPDATE A UNIT ONLY BY MANAGER.
}
