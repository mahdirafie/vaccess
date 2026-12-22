import { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { City } from './entities/city.entity';

@Injectable()
export class CityRepository extends EntityRepository<City> {
  findByProvinceId(provinceId: string) {
    return this.find(
      { province: provinceId },
      { orderBy: { name: 'asc' }, populate: ['province'] },
    );
  }
}