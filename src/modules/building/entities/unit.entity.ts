import {
    Entity,
    Property,
    OptionalProps,
    ManyToMany,
    Collection,
    ManyToOne,
    OneToMany,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';
import { Resident } from '../../resident/entities/resident.entity';
import { Building } from './building.entity';
import { ResidentUnitPivot } from '../../resident/entities/resident-unit-pivot.entity';

@Entity({ tableName: 'units' })
export class Unit extends BaseEntity {
    [OptionalProps]!: 'createdAt';

    @ManyToOne(() => Building, { deleteRule: 'cascade' })
    building!: Building;

    @OneToMany(() => ResidentUnitPivot, pivot => pivot.unit)
    pivots = new Collection<ResidentUnitPivot>(this);

    @Property({ type: 'int' })
    floor!: number;

    @Property({ type: 'string' })
    name!: string;
}
