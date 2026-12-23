import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BuildingLocationService } from '../providers/building-location.service';
import { CitiesListQueryDto } from '../dto/cities-list-query.dto';

@ApiTags('building')
@Controller('building')
export class BuildingLocationController {
  constructor(
    private readonly buildingLocationService: BuildingLocationService,
  ) {}

  @Get('provinces')
  @ApiOperation({ summary: 'List Iran provinces (reference data)' })
  listProvinces() {
    return this.buildingLocationService.listProvinces();
  }

  @Get('cities')
  @ApiOperation({ summary: 'List cities in a province' })
  listCities(@Query() query: CitiesListQueryDto) {
    return this.buildingLocationService.listCitiesByProvince(query.provinceId);
  }
}