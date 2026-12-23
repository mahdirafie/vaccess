import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ResidentService } from './resident.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { AddResidencyDTO } from './dto/add-residency.dto';
import { UpdateResidentDTO } from './dto/update-resident.dto';
import { Roles } from '../auth/decorator/roles.decorator';
import { RoleEnum } from '../auth/enum/role.enum';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('resident')
export class ResidentController {
  constructor(private readonly residentService: ResidentService) { }
  
  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.residentService.findAll(filters);
  }
  
  @Roles(RoleEnum.MANAGER)
  @UseGuards(RolesGuard)
  @Post()
  addResidency(@Body() dto: AddResidencyDTO) {
    return this.residentService.addResidencyForAUnit(dto);
  }

  @Roles(RoleEnum.MANAGER)
  @UseGuards(RolesGuard)
  @Patch(':id')
  updateResident(@Body() dto: UpdateResidentDTO, @Param('id') residentId: string) {
    return this.residentService.updateResident(dto, residentId);
  }

  @Roles(RoleEnum.MANAGER)
  @UseGuards(RolesGuard)
  @Patch('deactivate/:id')
  deactivateResidency(@Param('id') residentId: string) {
    return this.residentService.deactiveResidency(residentId);
  }
}
