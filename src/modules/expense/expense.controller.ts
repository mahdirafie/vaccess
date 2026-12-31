import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HEADER_BUILDING_ID } from '../../common/constants/building_id_header';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseListQueryDto } from './dto/expense-list-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseService } from './expense.service';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorator/roles.decorator';
import { RoleEnum } from '../auth/enum/role.enum';

@ApiTags('expense')
@Roles(RoleEnum.MANAGER)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('expense')
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post()
  create(
    @Body() dto: CreateExpenseDto,
    @Headers(HEADER_BUILDING_ID) buildingId: string,
  ) {
    return this.expenseService.create(dto, buildingId);
  }

  @Get()
  findAll(
    @Query() query: ExpenseListQueryDto,
    @Headers(HEADER_BUILDING_ID) buildingId: string,
  ) {
    return this.expenseService.findAll(buildingId, query);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Headers(HEADER_BUILDING_ID) buildingId: string,
  ) {
    return this.expenseService.findOne(id, buildingId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
    @Headers(HEADER_BUILDING_ID) buildingId: string,
  ) {
    return this.expenseService.update(id, buildingId, dto);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @Headers(HEADER_BUILDING_ID) buildingId: string,
  ) {
    return this.expenseService.remove(id, buildingId);
  }
}