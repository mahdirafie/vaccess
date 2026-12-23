import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ResidentService } from './resident.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { AddResidencyDTO } from './dto/add-residency.dto';

@Controller('resident')
export class ResidentController {
  constructor(private readonly residentService: ResidentService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.residentService.findAll(filters);
  }

  @Post()
  addResidency(@Body() dto: AddResidencyDTO) {
    return this.residentService.addResidencyForAUnit(dto);
  }
}
