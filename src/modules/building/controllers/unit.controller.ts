import { Body, Controller, Get, Header, Headers, Post, Query, UseGuards } from '@nestjs/common';
import { BuildingService } from '../providers/building.service';
import { CreateUnitDTO } from '../dto/create-unit.dto';
import { Roles } from '../../auth/decorator/roles.decorator';
import { RoleEnum } from '../../auth/enum/role.enum';
import { RolesGuard } from '../../auth/guards/roles.guard';
import type { AccessTokenPayload } from '../../auth/interface/auth.interface';
import { User } from '../../auth/decorator/user.decorator';

@Controller('unit')
export class UnitController {
  constructor(private readonly buildingService: BuildingService) { }

  // ONE API TO GET UNITS BY BUILDING ID ONLY FOR MANAGER.
  @Post('create')
  create(@Body() dto: CreateUnitDTO, @Headers('xbuilding_id') buildingId: string) {
    return this.buildingService.createUnit(dto, buildingId);
  }

  @Roles(RoleEnum.MANAGER)
  @UseGuards(RolesGuard)
  @Get()
  findUnitsByBuildingId(@Headers('xbuilding_id') buildingId: string,
    @User() user: AccessTokenPayload
  ) {
    return this.buildingService.findUnitsByBuildingId(buildingId, user.sub);
  }


  // ONE API TO DELETE A UNIT ONLY BY MANAGER.

  // ONE API TO UPDATE A UNIT ONLY BY MANAGER.
}
