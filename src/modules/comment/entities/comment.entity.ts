import {
  Entity,
  Property,
  OptionalProps,
  ManyToOne,
  OneToOne,
  Check,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';
import { User } from '../../user/entities/user.entity';
import { Reservation } from '../../reservation/entities/reservation.entity';

@Entity({ tableName: 'comments' })
@Check({ expression: 'score >= 0 AND score <= 5' })
export class Comment extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @ManyToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @OneToOne(() => Reservation, { owner: true })
  reservation?: Reservation;

  @Property({ type: 'string', nullable: false })
  content!: string;

  @Property({ type: 'int', nullable: false })
  score!: number;
}
