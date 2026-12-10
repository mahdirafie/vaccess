import { Entity, OptionalProps, ManyToOne } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { Salon } from '../../salon/entities/salon.entity';
import { Barber } from '../../barber/entities/barber.entity';
import { Skill } from '../../skill/entities/skill.entity';

@Entity({ tableName: 'samples' })
export class Sample extends BaseEntity {
  [OptionalProps]!: 'createdAt';

  @ManyToOne(() => Salon, { deleteRule: 'cascade' })
  salon!: Salon;

  @ManyToOne(() => Barber, { deleteRule: 'cascade' })
  barber!: Barber;

  @ManyToOne(() => Skill, { deleteRule: 'cascade' })
  skill!: Skill;
}
