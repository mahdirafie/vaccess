import { Entity, Enum, OptionalProps, Property, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/entity/base.entity';
import { RoleEnum } from '../enum/role.enum';

@Entity({ tableName: 'otps' })
@Unique({ properties: ['phone', 'role'] })
export class Otp extends BaseEntity {
  [OptionalProps]?: 'createdAt' | 'retryCount' | 'lastSentAt';

  @Enum(() => RoleEnum)
  role!: RoleEnum;

  @Property({ type: 'string', length: 11 })
  phone!: string;

  @Property({ type: 'string', length: 64, hidden: true })
  otpHash!: string;

  @Property({ type: 'smallint', default: 0 })
  retryCount = 0;

  @Property({ type: 'timestamptz' })
  expireAt!: Date;

  @Property({ type: 'timestamptz' })
  lastSentAt: Date = new Date();
}
