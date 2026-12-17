import { Controller, Get, Query } from '@nestjs/common';
import { BuildingService } from './building.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Controller('user')
export class BuildingController {
  constructor(private readonly buildingService: BuildingService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.buildingService.findAll(filters);
  }
}
