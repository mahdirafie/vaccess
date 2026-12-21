import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ManagerService } from './manager.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { ManagerBuildingDTO } from './dto/manager-building.dto';

@Controller('manager')
export class ManagerController {
  constructor(private readonly managerService: ManagerService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.managerService.findAll(filters);
  }

  @Post('create/manager-building')
  create(@Body() dto: ManagerBuildingDTO) {
    return this.managerService.createManagerAndBuilding(dto);
  }
}
