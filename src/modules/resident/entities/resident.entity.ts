import { Entity, OptionalProps, OneToOne, ManyToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { User } from '../../user/entities/user.entity';
import { Unit } from '../../building/entities/unit.entity';

@Entity({ tableName: 'residents' })
export class Resident extends BaseEntity {
    [OptionalProps]!: 'createdAt';

    @OneToOne(() => User, { deleteRule: 'cascade' })
    user!: User;

    // @ManyToMany(() => Unit, unit => unit.residents)
    // units = new Collection<Unit>(this);
}
