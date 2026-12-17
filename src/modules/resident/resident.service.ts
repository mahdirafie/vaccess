import { BadRequestException, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { ResidentRepository } from './resident.repository';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class ResidentService {
  constructor(
    private readonly residentRepository: ResidentRepository,
    private readonly em: EntityManager,
  ) {}

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.residentRepository.findAllPaginated(rest, cursor, limit);
  }

  async findOneByPhoneOrFail(phone: string) {
    // const user = await this.residentRepository.findOne({ phone });
    // if (!user) {
    //   throw new BadRequestException('USer not found!');
    // }
  }
}
