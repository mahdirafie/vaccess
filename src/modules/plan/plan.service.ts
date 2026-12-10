import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PlanRepository } from './plan.repository';

@Injectable()
export class PlanService {
  constructor(private readonly planRepository: PlanRepository) {}

  async create(createPlanDto: CreatePlanDto) {
    const plan = this.planRepository.create(createPlanDto);
    await this.planRepository.getEntityManager().persistAndFlush(plan);
    return plan;
  }

  async findAll() {
    return this.planRepository.findAll({
      orderBy: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const plan = await this.planRepository.findOne({ id });
    if (!plan) {
      throw new NotFoundException('Plan not found');
    }
    return plan;
  }

  async update(id: string, updatePlanDto: UpdatePlanDto) {
    const plan = await this.findOne(id);
    this.planRepository.assign(plan, updatePlanDto);
    await this.planRepository.getEntityManager().flush();
    return plan;
  }

  async remove(id: string) {
    const plan = await this.findOne(id);
    await this.planRepository.getEntityManager().removeAndFlush(plan);
    return { id };
  }
}
