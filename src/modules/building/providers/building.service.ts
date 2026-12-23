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

  async createUnit(dto: CreateUnitDTO, buildingId: string) {
    return this.em.transactional(async (em) => {
      const existingUnit = await em.findOne(Unit, { name: dto.unitName, building: { id: buildingId } });
      if (existingUnit) {
        throw new HttpException("A UNIT FOR THIS BUILDING ALREADY EXISTS WITH THIS NAME!", HttpStatus.BAD_REQUEST);
      }

      const building = await em.findOne(Building, { id: buildingId });

      if (!building) {
        throw new HttpException(
          'NO BUILDING FOUND WITH THE PROVIDED ID!',
          HttpStatus.NOT_FOUND,
        );
      }

      const user = await em.findOne(User, { phone: dto.phone });

      if (!user) {
        throw new HttpException(
          'COULD NOT FIND THE USER!',
          HttpStatus.NOT_FOUND,
        );
      }

      const existing = await em.findOne(Resident, { user });
      let resident = null;
      if (existing) {
        resident = existing;
      } else {
        resident = em.create(Resident, { user });
      }


      const unit = em.create(Unit, {
        floor: dto.floor,
        name: dto.unitName,
        building,
      });

      const pivot = em.create(ResidentUnitPivot, {
        resident,
        unit,
        memberCount: dto.memberCount,
        startedAt: new Date(),
        finishAt: null,
      });

      await em.flush();

      return { resident, unit, pivot };
    });
  }

  async findUnitsByBuildingId(buildingId: string) {
  const building = await this.em.findOne(
    Building,
    { id: buildingId },
    {
      populate: ['units.pivots.resident'],
      populateWhere: {
        units: {
          pivots: {
            isActive: true
          }
        }
      },
    },
  );

  if (!building) {
    throw new HttpException('BUILDING NOT FOUND!', HttpStatus.NOT_FOUND);
  }

  return {
    buildingId,
    units: building.units,
  };
}
}
