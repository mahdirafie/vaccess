import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from '../dto/users-list-query.dto';
import { BuildingRepository } from '../repositories/building.repository';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateUnitDTO } from '../dto/create-unit.dto';
import { User } from '../../user/entities/user.entity';
import { Resident } from '../../resident/entities/resident.entity';
import { Unit } from '../entities/unit.entity';
import { Building } from '../entities/building.entity';
import { ResidentUnitPivot } from '../../resident/entities/resident-unit-pivot.entity';
import { RoleEnum } from '../../auth/enum/role.enum';

@Injectable()
export class BuildingService {
  constructor(
    private readonly buildingRepository: BuildingRepository,
    private readonly em: EntityManager,
  ) { }

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.buildingRepository.findAllPaginated(rest, cursor, limit);
  }

  async findOneByPhoneOrFail(phone: string) {
    // const user = await this.userRepository.findOne({ phone });
    // if (!user) {
    //   throw new BadRequestException('USer not found!');
    // }
  }
}
