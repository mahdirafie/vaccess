import { Entity, OptionalProps, OneToOne, Property } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'admins' })
export class Admin extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @OneToOne(() => User, { deleteRule: 'cascade' })
  user!: User;
}
