import { Entity, Property, OptionalProps, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';

@Entity({ tableName: 'admins' })
@Unique({ properties: ['phone'] })
export class Admin extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Property({ nullable: true })
  firstName!: string | null;

  @Property({ nullable: true })
  lastName!: string | null;

  @Property({ length: 11, type: 'string' })
  phone!: string;
}
