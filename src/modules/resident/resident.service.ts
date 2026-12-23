import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PersonListQueryDto } from './dto/users-list-query.dto';
import { ResidentRepository } from './resident.repository';
import { EntityManager } from '@mikro-orm/postgresql';
import { AddResidencyDTO } from './dto/add-residency.dto';
import { Unit } from '../building/entities/unit.entity';
import { Resident } from './entities/resident.entity';
import { User } from '../user/entities/user.entity';
import { ResidentUnitPivot } from './entities/resident-unit-pivot.entity';
import { UpdateResidentDTO } from './dto/update-resident.dto';

@Injectable()
export class ResidentService {
  constructor(
    private readonly residentRepository: ResidentRepository,
    private readonly em: EntityManager,
  ) { }

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.residentRepository.findAllPaginated(rest, cursor, limit);
  }

  async addResidencyForAUnit(dto: AddResidencyDTO) {
    return await this.em.transactional(async (em) => {
      const unit = await em.findOne(Unit, {
        id: dto.unitId,
      });

      if (!unit) {
        throw new HttpException(
          'COULD NOT FIND THE UNIT WITH THE SPECIFIED ID.',
          HttpStatus.NOT_FOUND,
        );
      }

      let resident = await this.findOneOrReturnNull(dto.phone);
      if (!resident) {
        const user = em.create(User, { firstName: dto.fname, lastName: dto.lname, phone: dto.phone });
        em.persist(user);
        resident = em.create(Resident, { user });
        em.persist(resident);
      }

      const existingResidency = await em.findOne(ResidentUnitPivot, {
        unit,
        resident,
        isActive: true,
      });

      if (existingResidency) {
        throw new HttpException(
          'RESIDENT ALREADY BELONGS TO THIS UNIT.',
          HttpStatus.CONFLICT,
        );
      }

      await em.nativeUpdate(ResidentUnitPivot, {
        unit: {
          id: unit.id
        },
      }, { isActive: false });

      const residency = em.create(ResidentUnitPivot, {
        unit,
        resident,
        isActive: true,
        memberCount: dto.memberCount
      });


      return residency;
    });
  }

  async findOneOrReturnNull(residentId: string) {
    const resident = await this.em.findOne(Resident, { id: residentId }, {
      populate: ['user']
    });
    if (!resident) {
      return null;
    }
    return resident;
  }

  async updateResident(dto: UpdateResidentDTO, residentId: string) {
    const resident = await this.findOneOrReturnNull(residentId);

    if (!resident) {
      throw new HttpException("RESIDENT NOT FOUND!", HttpStatus.NOT_FOUND);
    }

    if (dto.phone) {
      const existingResident = await this.em.findOne(Resident, {
        user: { phone: dto.phone },
        id: { $ne: residentId }
      });
      if (existingResident) {
        throw new HttpException("A USER WITH THIS PHONE NUMBER ALREADY EXISTS!", HttpStatus.BAD_REQUEST)
      }
    }

    const userPatch: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>> =
      {};
    if (dto.fname !== undefined) {
      userPatch.firstName = dto.fname;
    }
    if (dto.lname !== undefined) {
      userPatch.lastName = dto.lname;
    }
    if (dto.phone !== undefined) {
      userPatch.phone = dto.phone;
    }
    if (Object.keys(userPatch).length > 0) {
      this.em.assign(resident.user, userPatch);
    }

    await this.em.flush();
  }

  async deactiveResidency(residentId: string) {
    const resident = await this.em.findOne(Resident, {
      id: residentId
    });

    if(!resident) {
      throw new HttpException("NO RESIDENT FOUND WITH THE SPECIFIED ID!", HttpStatus.NOT_FOUND);
    }

    const residentUnit = await this.em.findOne(ResidentUnitPivot, {
      resident: {id: residentId}, isActive: true
    }, {
      orderBy: {createdAt: 'DESC'}
    });

    if(!residentUnit) {
      throw new HttpException("NO ACTIVE RESIDENCY FOUND TO DEACTIVATE", HttpStatus.NOT_FOUND);
    }

    // deactivate the resident unit:
    residentUnit.isActive = false;

    await this.em.flush();

    return {message: "decativated successfully!"};
  }
}
