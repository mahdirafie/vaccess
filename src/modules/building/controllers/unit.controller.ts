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
import { HEADER_BUILDING_ID } from '../../../common/constants/building_id_header';

@Roles(RoleEnum.MANAGER)
@UseGuards(JwtAuthGuard,RolesGuard)
@Controller('unit')
export class UnitController {
  constructor(private readonly unitService: UnitService) { }

  @Post('create')
  create(@Body() dto: CreateUnitDTO, @Headers(HEADER_BUILDING_ID) buildingId: string) {
    return this.unitService.createUnit(dto, buildingId);
  }

  @Get()
  findUnitsByBuildingId(@Headers(HEADER_BUILDING_ID) buildingId: string,
    @User() user: AccessTokenPayload
  ) {
    return this.unitService.findUnitsByBuildingId(buildingId, user.sub);
  }

  @Delete(':id')
  deleteUnit(@Param('id') unitId: string) {
    return this.unitService.deleteUnit(unitId);
  }

  @Patch(':id')
  updateUnit(@Param('id') unitId: string,@Body() dto: UpdateUnitDTO) {
    return this.unitService.updateUnit(unitId, dto);
  }
}
