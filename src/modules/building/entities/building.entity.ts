import {
  Entity,
  Property,
  OptionalProps,
  ManyToMany,
  Collection,
  OneToMany,
  Cascade,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';
import { Unit } from './unit.entity';

@Entity({ tableName: 'buildings' })
export class Building extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Property({ type: 'string', nullable: false })
  name!: string;

  @Property({ type: 'int' })
  floorCount!: number;

  @Property({ type: 'string', nullable: true })
  address?: string;

  @ManyToMany(() => Manager, (manager) => manager.buildings, {
    mappedBy: 'buildings',
  })
  managers = new Collection<Manager>(this);

  @OneToMany(() => Unit, (unit) => unit.building, {
    cascade: [Cascade.PERSIST, Cascade.REMOVE],
  })
  units = new Collection<Unit>(this);

  @Property({ type: 'string' })
  city!: string;

  @Property({ type: 'string' })
  province!: string;
}
