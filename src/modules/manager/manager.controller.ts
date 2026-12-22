import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ManagerService } from './manager.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { ManagerAddBuildingDto } from './dto/manager-add-building.dto';
import { ManagerBuildingDTO } from './dto/manager-building.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { User } from '../auth/decorator/user.decorator';
import { RoleEnum } from '../auth/enum/role.enum';
import type { AccessTokenPayload } from '../auth/interface/auth.interface';

@Controller('manager')
export class ManagerController {
  constructor(private readonly managerService: ManagerService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.managerService.findAll(filters);
  }

  @Post('create/manager-building')
  createManagerAndBuilding(@Body() dto: ManagerBuildingDTO) {
    return this.managerService.createManagerAndBuilding(dto);
  }

  @Post('buildings')
  @Roles(RoleEnum.MANAGER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  addBuilding(
    @User() user: AccessTokenPayload,
    @Body() dto: ManagerAddBuildingDto,
  ) {
    return this.managerService.addBuildingForManager(user.sub, dto);
  }
}
