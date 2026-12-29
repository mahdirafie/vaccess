import { Entity, Enum, ManyToOne, Property, Unique } from "@mikro-orm/core";
import { AccessStatus } from "../enums/access_status.enum";
import { Unit } from "../../building/entities/unit.entity";
import { AccessControl } from "./access_control.entity";
import { BaseEntity } from "../../../common/entity/base.entity";

@Entity({ tableName: 'access_units' })
@Unique({ 'properties': ['unit', 'accessControl'] })
export class AccessUnit extends BaseEntity {
    @Enum(() => AccessStatus)
    status!: AccessStatus

    @ManyToOne(() => Unit, { deleteRule: 'cascade' })
    unit!: Unit;

    @ManyToOne(() => AccessControl, { deleteRule: 'cascade' })
    accessControl!: AccessControl;
}