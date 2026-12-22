import { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Province } from './entities/province.entity';

@Injectable()
export class ProvinceRepository extends EntityRepository<Province> {
  findAllOrdered() {
    return this.findAll({ orderBy: { name: 'asc' } });
  }
}