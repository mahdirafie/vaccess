import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Headers } from '@nestjs/common';
import { AccessControlService } from './access_control.service';
import { CreateAccessControlDto } from './dto/create-access_control.dto';
import { UpdateAccessControlDto } from './dto/update-access_control.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { RoleEnum } from '../auth/enum/role.enum';
import { RolesGuard } from '../auth/guards/roles.guard';


@Roles(RoleEnum.MANAGER)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('access-control')
export class AccessControlController {
  constructor(private readonly accessControlService: AccessControlService) { }

  @Post()
  create(@Body() createAccessControlDto: CreateAccessControlDto, @Headers('xbuilding_id') buildingId: string) {
    return this.accessControlService.create(createAccessControlDto, buildingId);
  }

  @Get()
  findAll() {
    return this.accessControlService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.accessControlService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAccessControlDto: UpdateAccessControlDto) {
    return this.accessControlService.update(+id, updateAccessControlDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.accessControlService.remove(+id);
  }
}
