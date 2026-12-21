import { Controller, Get, Query } from '@nestjs/common';
import { ManagerService } from './manager.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Controller('user')
export class ManagerController {
  constructor(private readonly managerService: ManagerService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.managerService.findAll(filters);
  }

  // 
}
