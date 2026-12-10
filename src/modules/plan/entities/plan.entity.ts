import { Entity, Property, OptionalProps, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';

@Entity({ tableName: 'plans' })
@Unique({ properties: ['title', 'months'] })
export class Plan extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @Property()
  title!: string;

  @Property({ type: 'int' })
  price!: number;

  @Property({ type: 'int' })
  maxBarbers!: number;

  @Property({ type: 'int' })
  months!: number;

  @Property({ type: 'json' })
  descriptions!: string[];
}
