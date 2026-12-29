import {
  Entity,
  Property,
  OptionalProps,
  ManyToMany,
  Collection,
  OneToMany,
  ManyToOne,
  Cascade,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';
import { Unit } from './unit.entity';
import { City } from './city.entity';
import { AccessControl } from '../../access_control/entities/access_control.entity';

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

  @ManyToOne(() => City, { deleteRule: 'restrict' })
  city!: City;

  @OneToMany(() => AccessControl, accessControl => accessControl.building)
  accessControls = new Collection<AccessControl>(this);
}
