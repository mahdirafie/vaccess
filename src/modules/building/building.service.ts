import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { BuildingRepository } from './building.repository';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateUnitDTO } from './dto/create-unit.dto';
import { User } from '../auth/decorator/user.decorator';
import { Resident } from '../resident/entities/resident.entity';

@Injectable()
export class BuildingService {
  constructor(
    private readonly userRepository: BuildingRepository,
    private readonly em: EntityManager,
  ) { }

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

  async createUnit(dto: CreateUnitDTO) {
    const resident = await this.em.transactional(async (em) => {
      let user = await em.findOne(User, { phone: dto.phone });
      if (!user) {
        throw new HttpException("COULD NOT FIND THE USER!", HttpStatus.NOT_FOUND);
      }

      const existing = await em.findOne(Resident, { user });
      if (existing) {
        throw new HttpException("THE RESIDENT ALREADY EXISTS!", HttpStatus.BAD_REQUEST);
      }
      user = em.create(User, { firstName: dto.floor, lastName: dto.lname, phone: dto.phone });
      const resident = em.create(Resident, { user });
      await em.flush();

      return resident;
    });

    
  }
}
