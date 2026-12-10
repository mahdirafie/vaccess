import { Controller, Get, Query } from '@nestjs/common';
import { AdminService } from './admin.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Controller('admin')
export class AdminController {
  constructor(private readonly userService: AdminService) {}

  @Get()
  findAll(@Query() filters: PersonListQueryDto) {
    return this.userService.findAll(filters);
  }
}
