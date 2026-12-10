import {
    BaseEntity,
    Entity,
    PrimaryKey,
    Property,
  } from '@mikro-orm/core';
  
  @Entity()
  export class User extends BaseEntity {
  
    @PrimaryKey()
    id!: number;
  
    @Property()
    name!: string;
  
    @Property({ nullable: true })
    address?: string;
  
    @Property()
    createdAt: Date = new Date();
  }