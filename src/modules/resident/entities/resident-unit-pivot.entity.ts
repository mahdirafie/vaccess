import { Entity, ManyToOne, OneToMany, OptionalProps, Property } from '@mikro-orm/core';
import { Unit } from '../../building/entities/unit.entity';
import { Resident } from './resident.entity';
import { BaseEntity } from '../../../common/entity/base.entity';

@Entity({ tableName: 'resident_unit_pivot' })
export class ResidentUnitPivot extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'startedAt';

  @Property({ type: 'int', nullable: false })
  memberCount!: number;

  @Property({ type: 'timestamptz', default: 'now()'})
  startedAt!: Date;

  @Property({ type: 'timestamptz', nullable: true })
  finishAt?: Date;

  @ManyToOne(() => Unit)
  unit!: Unit;

  @ManyToOne(() => Resident)
  resident!: Resident;

  @Property({type: 'boolean', default: 'true'})
  isActive?: boolean;
}
