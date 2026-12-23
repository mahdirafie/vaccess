import {
  Entity,
  Property,
  OptionalProps,
  Unique,
  OneToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';
import { Admin } from '../../admin/entities/admin.entity';
import { Resident } from '../../resident/entities/resident.entity';
import { UserRepository } from '../user.repository';

@Entity({ tableName: 'users', repository: () => UserRepository })
@Unique({ properties: ['phone'] })
export class User extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @Property({ nullable: true })
  firstName!: string | null;

  @Property({ nullable: true })
  lastName!: string | null;

  @Property({ length: 11, type: 'string', unique: true })
  phone!: string;

  // @OneToOne(() => Manager, { deleteRule: 'cascade' })
  // manager!: Manager;

  // @OneToOne(() => Admin, { deleteRule: 'cascade' })
  // admin!: Admin;

  // @OneToOne(() => Resident, { deleteRule: 'cascade' })
  // resident!: Resident;
}
