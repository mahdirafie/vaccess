import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  ManyToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Building } from '../../building/entities/building.entity';

@Entity({ tableName: 'residents' })
@Unique({ properties: ['phone'] })
export class Barber extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @ManyToOne(() => Building, { deleteRule: 'cascade' })
  building!: Building;

  @Property({ nullable: true })
  firstName!: string | null;

  @Property({ nullable: true })
  lastName!: string | null;

  @Property({ length: 11, type: 'string' })
  phone!: string;

  @Property({ default: true })
  gender!: boolean;
}
