import { Entity, OptionalProps, OneToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'residents' })
export class Resident extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @OneToOne(() => User, { deleteRule: 'cascade' })
  user!: User;
}
