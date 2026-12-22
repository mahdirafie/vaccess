import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ManagerService } from './manager.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { ManagerAddBuildingDto } from './dto/manager-add-building.dto';
import { ManagerBuildingDTO } from './dto/manager-building.dto';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-auth.guard';
import { RoleEnum } from '../auth/enum/role.enum';
import type { AuthenticatedRequest } from '../auth/interface/auth.interface';

@Controller('manager')
export class ManagerController {
  constructor(private readonly managerService: ManagerService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.managerService.findAll(filters);
  }

  @Post('create/manager-building')
  @UseGuards(OptionalJwtAuthGuard)
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ManagerBuildingDTO,
  ) {
    if (req.user?.role === RoleEnum.MANAGER) {
      const buildingDto: ManagerAddBuildingDto = {
        buildingName: dto.buildingName,
        city: dto.city,
        provice: dto.provice,
        floorCount: dto.floorCount,
        address: dto.address,
      };
      return this.managerService.addBuildingForManager(
        req.user.sub,
        buildingDto,
      );
    }

    return this.managerService.createManagerAndBuilding(dto);
  }
}
