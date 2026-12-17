import { Collection, Entity, ManyToMany, OneToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Building } from '../../building/entities/building.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'managers' })
export class Manager extends BaseEntity {
  @OneToOne(() => User, { deleteRule: 'cascade' })
  user!: User;

  @ManyToMany(() => Building, (building) => building.managers, {
    owner: true
  })
  buildings = new Collection<Building>(this);
}
