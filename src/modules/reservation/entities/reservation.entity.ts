import { Entity, Property, OptionalProps, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';
import { Barber } from '../../barber/entities/barber.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'reservations' })
export class Reservation extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @ManyToOne(() => Barber, { deleteRule: 'cascade' })
  barber!: Barber;

  @ManyToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @Property({ type: 'timestamptz' })
  startedAt!: Date;

  @Property({ type: 'timestamptz' })
  finishedAt!: Date;
}
