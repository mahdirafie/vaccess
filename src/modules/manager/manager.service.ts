
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';

import { ManagerRepository } from './manager.repository';
import { ManagerBuildingDTO } from './dto/manager-building.dto';
import { Manager } from './entities/manager.entity';
import { User } from '../user/entities/user.entity';
import { Building } from '../building/entities/building.entity';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Injectable()
export class ManagerService {
  constructor(
    private readonly managerRepository: ManagerRepository,
    private readonly em: EntityManager,
  ) { }

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.managerRepository.findAllPaginated(rest, cursor, limit);
  }

  async createManagerAndBuilding(dto: ManagerBuildingDTO) {
    return this.em.transactional(async (em) => {

      // 1. Check whether a manager already exists
      const existing = await em.findOne(Manager, {
        user: {
          phone: dto.phone,
        },
      });

      if (existing) {
        throw new HttpException("A MANAGER WITH THIS PHONE NUMBER ALREADY EXISTS!",
          HttpStatus.BAD_REQUEST);
      }

      // 2. Check whether the phone belongs to another user
      const existingUser = await em.findOne(User, {
        phone: dto.phone,
      });

      if (existingUser) {
        throw new HttpException("A USER WITH THIS PHONE NUMBER ALREADY EXISTS!",
          HttpStatus.BAD_REQUEST);
      }

      // 3. Create User
      const user = em.create(User, {
        firstName: dto.fname,
        lastName: dto.lname,
        phone: dto.phone,
      });

      // 4. Create Manager
      const manager = em.create(Manager, {
        user,
      });

      // 5. Create Building
      const building = em.create(Building, {
        name: dto.buildingName,
        city: dto.city,
        province: dto.provice,
        floorCount: dto.floorCount,
        address: dto.address,
      });

      // 6. Associate Manager with Building
      manager.buildings.add(building);

      // 7. Persist everything
      await em.flush();

      return manager;
    });
  }
}
