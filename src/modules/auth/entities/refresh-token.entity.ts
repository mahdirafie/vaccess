import {
  Entity,
  Enum,
  OptionalProps,
  Property,
  ManyToOne,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { RoleEnum } from '../enum/role.enum';
import { Building } from '../../building/entities/building.entity';

@Entity({ tableName: 'refresh_tokens' })
export class RefreshToken extends BaseEntity {
  [OptionalProps]?: 'createdAt' | 'salon';

  @ManyToOne(() => Building, { nullable: true, deleteRule: 'cascade' })
  building?: Building | null;

  @Property({ type: 'string', length: 26 })
  personId!: string;

  @Enum(() => RoleEnum)
  role!: RoleEnum;

  @Property({ type: 'string', length: 64, unique: true })
  hashedToken!: string;

  @Property({ type: 'timestamptz' })
  expireAt!: Date;
}
