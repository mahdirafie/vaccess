import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Expense } from './entities/expense.entity';
import { ExpenseService } from './expense.service';
import { ExpenseController } from './expense.controller';
import { ExpenseRepository } from './expense.repository';

@Module({
  imports: [MikroOrmModule.forFeature([Expense])],
  controllers: [ExpenseController],
  providers: [ExpenseRepository, ExpenseService],
})
export class ExpenseModule {}
