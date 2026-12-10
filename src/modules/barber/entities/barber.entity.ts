import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  ManyToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';

@Entity({ tableName: 'barbers' })
@Unique({ properties: ['phone'] })
export class Barber extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @Property({ nullable: true })
  firstName!: string | null;

  @Property({ nullable: true })
  lastName!: string | null;

  @Property({ length: 11, type: 'string' })
  phone!: string;

  @Property({ default: true })
  gender!: boolean;
}
