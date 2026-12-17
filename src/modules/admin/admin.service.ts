import { BadRequestException, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { AdminRepository } from './admin.repository';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class AdminService {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly em: EntityManager,
  ) {}

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.adminRepository.findAllPaginated(rest, cursor, limit);
  }

  async findOneByPhoneOrFail(phone: string) {
    // const admin = await this.adminRepository.findOne({ phone });
    // if (!admin) {
    //   throw new BadRequestException('USer not found!');
    // }
  }
}
