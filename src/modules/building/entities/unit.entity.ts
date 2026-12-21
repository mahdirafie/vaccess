import {
    Entity,
    Property,
    OptionalProps,
    ManyToMany,
    Collection,
    ManyToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Manager } from '../../manager/entities/manager.entity';
import { Resident } from '../../resident/entities/resident.entity';
import { Building } from './building.entity';

@Entity({ tableName: 'units' })
export class Unit extends BaseEntity {
    [OptionalProps]!: 'createdAt';


    @ManyToOne(() => Building, { deleteRule: 'cascade' })
    building!: Building;

    // @ManyToMany(() => Resident, (resident) => resident.units)
    // residents = new Collection<Resident>(this);
    //RESIDENT UNIT ENTITY JUNCTION TABLE. should be defined.
}
