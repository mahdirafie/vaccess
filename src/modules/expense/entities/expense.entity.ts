import { Entity, ManyToOne, OptionalProps, Property } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Building } from '../../building/entities/building.entity';

@Entity({ tableName: 'expenses' })
export class Expense extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => Building, { deleteRule: 'cascade' })
  building!: Building;

  @Property({ type: 'string' })
  title!: string;

  @Property({ type: 'text' })
  description!: string;

  @Property({ type: 'json', nullable: true })
  imagePaths?: string[];

  @Property({ type: 'int' })
  amount!: number;

  @Property({ type: 'timestamptz', defaultRaw: 'now()' })
  expensedAt: Date = new Date();
}
