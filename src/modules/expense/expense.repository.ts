import { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Expense } from './entities/expense.entity';

export interface ExpenseListFilters {
  buildingId: string;
  search?: string;
  minAmount?: number;
  maxAmount?: number;
  expensedAtFrom?: Date;
  expensedAtTo?: Date;
}

@Injectable()
export class ExpenseRepository extends EntityRepository<Expense> {
  async findAllPaginated(
    filters: ExpenseListFilters,
    cursor?: string,
    limit = 25,
  ) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 25), 100);

    const qb = this.createQueryBuilder('e').select('e.*');

    qb.andWhere({ building: filters.buildingId });

    if (cursor?.trim()) {
      qb.andWhere({ id: { $gt: cursor.trim() } });
    }

    const search = filters.search?.trim();
    if (search) {
      qb.andWhere({
        $or: [
          { title: { $ilike: `%${search}%` } },
          { description: { $ilike: `%${search}%` } },
        ],
      });
    }

    if (filters.minAmount !== undefined) {
      qb.andWhere({ amount: { $gte: filters.minAmount } });
    }

    if (filters.maxAmount !== undefined) {
      qb.andWhere({ amount: { $lte: filters.maxAmount } });
    }

    if (filters.expensedAtFrom) {
      qb.andWhere({ expensedAt: { $gte: filters.expensedAtFrom } });
    }

    if (filters.expensedAtTo) {
      qb.andWhere({ expensedAt: { $lte: filters.expensedAtTo } });
    }

    qb.orderBy({ id: 'asc' });
    qb.limit(safeLimit + 1);

    const rows = await qb.getResult();
    const hasNextPage = rows.length > safeLimit;
    const items = hasNextPage ? rows.slice(0, safeLimit) : rows;
    const nextCursor =
      hasNextPage && items.length > 0
        ? String(items[items.length - 1].id)
        : null;

    return {
      items,
      pagination: {
        hasNextPage,
        nextCursor,
      },
    };
  }
}
