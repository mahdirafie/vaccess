import { EntityManager } from '@mikro-orm/postgresql';
import { Injectable, NotFoundException } from '@nestjs/common';
import { Building } from '../building/entities/building.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ExpenseListQueryDto } from './dto/expense-list-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { Expense } from './entities/expense.entity';
import { ExpenseRepository } from './expense.repository';

@Injectable()
export class ExpenseService {
  constructor(
    private readonly em: EntityManager,
    private readonly expenseRepository: ExpenseRepository,
  ) {}

  async create(dto: CreateExpenseDto, buildingId: string) {
    const buildingRef = this.em.getReference(Building, buildingId);
    const expense = this.em.create(Expense, {
      building: buildingRef,
      title: dto.title,
      amount: dto.amount,
      imagePaths: dto.images,
      description: dto.description,
      expensedAt: dto.expensedAt ? new Date(dto.expensedAt) : new Date(),
    });

    await this.em.persistAndFlush(expense);
    return expense;
  }

  findAll(buildingId: string, filters: ExpenseListQueryDto) {
    const {
      cursor,
      limit,
      search,
      minAmount,
      maxAmount,
      expensedAtFrom,
      expensedAtTo,
    } = filters;

    return this.expenseRepository.findAllPaginated(
      {
        buildingId,
        search,
        minAmount,
        maxAmount,
        expensedAtFrom,
        expensedAtTo,
      },
      cursor,
      limit,
    );
  }

  async findOne(id: string, buildingId: string) {
    const expense = await this.expenseRepository.findOne({
      id,
      building: { id: buildingId },
    });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    return expense;
  }

  async update(id: string, buildingId: string, dto: UpdateExpenseDto) {
    const expense = await this.findOne(id, buildingId);

    this.em.assign(expense, {
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.amount !== undefined && { amount: dto.amount }),
      ...(dto.images !== undefined && { imagePaths: dto.images }),
      ...(dto.expensedAt !== undefined && {
        expensedAt: new Date(dto.expensedAt),
      }),
    });

    await this.em.flush();
    return expense;
  }

  async remove(id: string, buildingId: string) {
    const expense = await this.findOne(id, buildingId);
    await this.em.removeAndFlush(expense);
  }
}