import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import type { City } from './city.entity';
import { ProvinceRepository } from '../repositories/province.repository';

@Entity({ tableName: 'provinces', repository: () => ProvinceRepository })
export class Province extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Unique()
  @Property({ type: 'int' })
  officialId!: number;

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'string' })
  slug!: string;

  @Property({ type: 'string', nullable: true })
  telPrefix?: string;

  @OneToMany('City', (city: City) => city.province)
  cities = new Collection<City>(this);
}