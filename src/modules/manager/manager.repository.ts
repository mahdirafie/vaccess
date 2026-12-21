import { EntityRepository } from '@mikro-orm/postgresql';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Manager } from './entities/manager.entity';
import { ManagerBuildingDTO } from './dto/manager-building.dto';
import { User } from '../auth/decorator/user.decorator';
import { CreateManagerDTO } from './dto/create-manager.dto';

export interface PersonListFilters {
  search?: string;
  industryId?: number;
  skillId?: number;
  interestId?: number;
  certificateId?: number;
  countryId?: number;
}

export interface PersonCursor {
  id: number;
}

@Injectable()
export class ManagerRepository extends EntityRepository<Manager> {
  // constructor(private readonly entityManager: EntityManager) {}

  async findAllPaginated(
    filters: PersonListFilters = {},
    cursor?: string,
    limit = 25,
  ) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 25), 100);

    const qb = this.createQueryBuilder('p').select('p.*');

    /*
     * Cursor pagination
     */
    if (cursor) {
      const cursorId = Number(cursor);

      if (Number.isFinite(cursorId)) {
        qb.andWhere({
          id: {
            $gt: cursorId,
          },
        });
      }
    }

    /*
     * Search
     */
    const search = filters.search?.trim();

    if (search) {
      qb.andWhere({
        $or: [
          { firstName: { $ilike: `%${search}%` } },
          { lastName: { $ilike: `%${search}%` } },
        ],
      });
    }

    /*
     * Industry
     */
    if (filters.industryId) {
      qb.andWhere({
        industry: filters.industryId,
      });
    }

    /*
     * Country
     */
    // if (filters.countryId) {
    //   const subQuery = this.entityManager
    //     .createQueryBuilder(PersonCountryRelation, 'pco')
    //     .select('pco.person')
    //     .where({
    //       country: filters.countryId,
    //     });

    //   qb.andWhere({
    //     id: {
    //       $in: subQuery,
    //     },
    //   });
    // }

    /*
     * Cursor pagination
     */
    qb.orderBy({
      id: 'asc',
    });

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

  async findByPhone(phone: string) {
    return this.getEntityManager().findOne(Manager, {
      user: {
        phone,
      },
    });
  }

  async createManager(dto: CreateManagerDTO) {
    const em = this.getEntityManager();

    // Check whether the phone number already exists
    const existingUser = await em.findOne(User, {
      phone: dto.phone,
    });

    if (existingUser) {
      throw new HttpException('A USER WITH THIS PHONE NUMBER ALREADY EXISTS!', HttpStatus.BAD_REQUEST);
    }

    const user = em.create(User, {
      firstName: dto.fname,
      lastName: dto.lname,
      phone: dto.phone,
    });

    const manager = em.create(Manager, {
      user,
    });

    await em.flush();

    return manager;
  }
}
