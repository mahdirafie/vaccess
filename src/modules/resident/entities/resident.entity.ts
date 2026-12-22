import {
  Entity,
  OptionalProps,
  OneToOne,
  ManyToMany,
  Collection,
  OneToMany,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { User } from '../../user/entities/user.entity';
import { Unit } from '../../building/entities/unit.entity';
import { ResidentUnitPivot } from './resident-unit-pivot.entity';

@Entity({ tableName: 'residents' })
export class Resident extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @OneToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @OneToMany(() => ResidentUnitPivot, (pivot) => pivot.resident)
  pivots = new Collection<ResidentUnitPivot>(this);
}
