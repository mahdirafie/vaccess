import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Province } from './entities/province.entity';

@Injectable()
export class ProvinceRepository extends EntityRepository<Province> {
  constructor(entityManager: EntityManager) {
    super(entityManager, Province);
  }

  findAllOrdered() {
    return this.findAll({ orderBy: { name: 'asc' } });
  }
}