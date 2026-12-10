import { Entity, Property, OptionalProps, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';

@Entity({ tableName: 'salons' })
@Unique({ properties: ['phone'] })
export class Building extends BaseEntity {
  [OptionalProps]!: 'createdAt' | 'gender';

  @Property({ nullable: false })
  name!: string;

  @Property()
  nameFa!: string;

  @Property()
  address!: string;

  @Property()
  lat!: string;

  @Property()
  long!: string;

  @Property({ length: 11, type: 'string' })
  phone!: string;

  @Property({ default: true })
  gender!: boolean;
}
