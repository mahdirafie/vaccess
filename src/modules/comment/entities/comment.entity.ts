import {
  Entity,
  Property,
  OptionalProps,
  ManyToOne,
  Check,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'comments' })
// @Check({ expression: 'score >= 0 AND score <= 5' })
export class Comment extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @Property({ type: 'string', nullable: false })
  content!: string;
}
