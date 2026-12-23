import { Body, Controller, Delete, Get, Header, Headers, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { BuildingService } from '../providers/building.service';
import { CreateUnitDTO } from '../dto/create-unit.dto';
import { Roles } from '../../auth/decorator/roles.decorator';
import { RoleEnum } from '../../auth/enum/role.enum';
import { JwtAuthGuard } from '../../auth/guards/auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import type { AccessTokenPayload } from '../../auth/interface/auth.interface';
import { User } from '../../auth/decorator/user.decorator';
import { UnitService } from '../providers/unit.service';
import { UpdateUnitDTO } from '../dto/update-unit.dto';

@Controller('unit')
export class UnitController {
  constructor(private readonly unitService: UnitService) { }

  @Post('create')
  create(@Body() dto: CreateUnitDTO, @Headers('xbuilding_id') buildingId: string) {
    return this.unitService.createUnit(dto, buildingId);
  }

  @Roles(RoleEnum.MANAGER)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get()
  findUnitsByBuildingId(@Headers('xbuilding_id') buildingId: string,
    @User() user: AccessTokenPayload
  ) {
    return this.unitService.findUnitsByBuildingId(buildingId, user.sub);
  }

  @Delete(':id')
  deleteUnit(@Param('id') unitId: string) {
    return this.unitService.deleteUnit(unitId);
  }

  @Patch(
    ':id'
  )
  updateUnit(@Param('id') unitId: string, dto: UpdateUnitDTO) {
    return this.unitService.updateUnit(unitId, dto);
  }
}
