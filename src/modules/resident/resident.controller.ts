import { Controller, Get, Query } from '@nestjs/common';
import { ResidentService } from './resident.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Controller('resident')
export class ResidentController {
  constructor(private readonly residentService: ResidentService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.residentService.findAll(filters);
  }

  // UPDATE RESIDENT INFORMATION BY RESIDENT AND MANAGER AND ADMIN
}
