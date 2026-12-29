import { Entity, ManyToOne, OptionalProps, Property } from "@mikro-orm/core";
import { Building } from "../../building/entities/building.entity";
import { BaseEntity } from "../../../common/entity/base.entity";

@Entity({tableName: 'access_controls'})
export class AccessControl extends BaseEntity {
    [OptionalProps]!: 'createdAt';
    
    @Property({type: 'string', unique: true, length: 11})
    phone!: string;

    @Property({type: 'string'})
    name!: string;

    @ManyToOne(() => Building, {deleteRule: 'cascade'})
    building!: Building;
}
