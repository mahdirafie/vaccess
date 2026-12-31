import { EntityManager } from "@mikro-orm/postgresql";
import { Injectable } from "@nestjs/common";
import { CreateExpenseDto } from "./dto/create-expense.dto";
import { Expense } from "./entities/expense.entity";

@Injectable()
export class ExpenseService {
    constructor(private readonly em: EntityManager) {}

    async createExpense(dto: CreateExpenseDto) {
        const expense = this.em.create(Expense, {
            title: dto.title,
            amount: dto.amount,
            imagePaths: dto.images,
            description: dto.description,
            expensedAt: dto.expensedAt ? new Date(dto.expensedAt) : new Date()
        });

        await this.em.persistAndFlush(expense);
    }
}