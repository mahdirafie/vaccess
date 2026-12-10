import { Entity, Property, OptionalProps, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';
import { Plan } from '../../plan/entities/plan.entity';

@Entity({ tableName: 'subscriptions' })
export class Subscription extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @ManyToOne(() => Plan, { deleteRule: 'cascade' })
  plan!: Plan;

  @Property({ type: 'boolean' })
  isActive!: boolean;

  @Property({ type: 'timestamptz' })
  startedAt!: Date;

  @Property({ type: 'timestamptz' })
  finishedAt!: Date;
}
