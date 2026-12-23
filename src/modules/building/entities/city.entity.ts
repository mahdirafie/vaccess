import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  ManyToOne,
  Index,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Province } from './province.entity';
import { CityRepository } from '../repositories/city.repository';

@Entity({ tableName: 'cities', repository: () => CityRepository })
@Index({ properties: ['province', 'name'] })
export class City extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Unique()
  @Property({ type: 'bigint' })
  officialId!: string;

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'string' })
  slug!: string;

  @ManyToOne(() => Province, { deleteRule: 'restrict' })
  province!: Province;
}