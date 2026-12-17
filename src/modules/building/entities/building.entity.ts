import {
  Entity,
  Property,
  OptionalProps,
  ManyToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';

@Entity({ tableName: 'buildings' })
export class Building extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Property({ nullable: false })
  name!: string;

  @Property({ type: 'int' })
  floorCount!: number;

  @Property()
  address!: string;

  @ManyToMany(() => Manager, (manager) => manager.buildings, {
    mappedBy: 'buildings',
  })
  managers = new Collection<Manager>(this);
}
