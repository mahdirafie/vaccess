import { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Plan } from './entities/plan.entity';

@Injectable()
export class PlanRepository extends EntityRepository<Plan> {}
