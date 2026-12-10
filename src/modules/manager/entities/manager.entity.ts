import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  ManyToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Building } from '../../building/entities/building.entity';

@Entity({ tableName: 'managers' })
@Unique({ properties: ['phone'] })
export class SalonOwner extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => Building, { deleteRule: 'cascade' })
  building!: Building;

  @Property({ nullable: true })
  firstName!: string | null;

  @Property({ nullable: true })
  lastName!: string | null;

  @Property({ length: 11, type: 'string' })
  phone!: string;
}
