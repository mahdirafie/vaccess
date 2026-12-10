import { Entity, Property, OptionalProps, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';

@Entity({ tableName: 'skills' })
export class Skill extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @Property({ unique: true })
  name!: string;
}
