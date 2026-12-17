import { BadRequestException, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { BuildingRepository } from './building.repository';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class BuildingService {
  constructor(
    private readonly userRepository: BuildingRepository,
    private readonly em: EntityManager,
  ) {}

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.userRepository.findAllPaginated(rest, cursor, limit);
  }

  async findOneByPhoneOrFail(phone: string) {
    // const user = await this.userRepository.findOne({ phone });
    // if (!user) {
    //   throw new BadRequestException('USer not found!');
    // }
  }
}
