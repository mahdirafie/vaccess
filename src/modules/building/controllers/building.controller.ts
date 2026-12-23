import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { BuildingService } from '../providers/building.service';
import { PersonListQueryDto } from '../dto/users-list-query.dto';
import { Roles } from '../../auth/decorator/roles.decorator';
import { RoleEnum } from '../../auth/enum/role.enum';
import { JwtAuthGuard } from '../../auth/guards/auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { UserDecorator } from '../../auth/decorator/user.decorator';
import { User } from '../../user/entities/user.entity';
import type { AccessTokenPayload } from '../../auth/interface/auth.interface';

@UseGuards(JwtAuthGuard)
@Controller('building')
export class BuildingController {
  constructor(private readonly buildingService: BuildingService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.buildingService.findAll(filters);
  }

  @Roles(RoleEnum.MANAGER)
  @UseGuards(RolesGuard)
  @Get('units')
  findUnitsByBuildingId(@Headers('xbuilding_id') buildingId: string,
                        @UserDecorator() user: AccessTokenPayload
) {
    return this.buildingService.findUnitsByBuildingId(buildingId, user.sub);
  }

  // ONE API TO REGISTER A BUILDING

  // ONE API TO REGISTER BUILDING AN MANAGER

  // ONE API TO GET THE MANAGER AND BUILDING INFORMATION

  // ONE API TO GET ALL THE BUILDINGS FOR ADMIN (ADMIN GUARD)

  // ONE API TO EDIT INFROMATION OF A BUILDING BY (MANAGER AND ADMIN) // separate apis

  // ONE API TO GET ONE BUIDLING FOR (MANAGER AND ADMIN) // separate apis

  // ONE API TO REMOVE A BUILDING BY (ADMIN) // separate apis (HARD DELETE)
}
