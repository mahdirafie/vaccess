import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';

import { ManagerRepository } from './manager.repository';
import { ManagerAddBuildingDto } from './dto/manager-add-building.dto';
import { ManagerBuildingDTO } from './dto/manager-building.dto';
import { Manager } from './entities/manager.entity';
import { User } from '../user/entities/user.entity';
import { Building } from '../building/entities/building.entity';
import { City } from '../building/entities/city.entity';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Injectable()
export class ManagerService {
  constructor(
    private readonly managerRepository: ManagerRepository,
    private readonly em: EntityManager,
  ) {}

  findAll(filters: PersonListQueryDto) {
    const { cursor, limit, ...rest } = filters;
    return this.managerRepository.findAllPaginated(rest, cursor, limit);
  }

  async addBuildingForManager(managerId: string, dto: ManagerAddBuildingDto) {
    return this.em.transactional(async (em) => {
      const manager = await em.findOne(
        Manager,
        { id: managerId },
        { populate: ['buildings'] },
      );

      if (!manager) {
        throw new HttpException('MANAGER NOT FOUND!', HttpStatus.NOT_FOUND);
      }

      const city = await em.findOne(City, { id: dto.cityId });
      if (!city) {
        throw new NotFoundException('City not found');
      }

      const building = em.create(Building, {
        name: dto.buildingName,
        city,
        floorCount: dto.floorCount,
        address: dto.address,
      });

      manager.buildings.add(building);
      await em.flush();

      return { building, manager };
    });
  }

  async createManagerAndBuilding(dto: ManagerBuildingDTO) {
    const fname = dto.fname?.trim();
    const lname = dto.lname?.trim();
    const phone = dto.phone?.trim();

    if (!fname || !lname || !phone) {
      throw new BadRequestException(
        'Manager first name, last name, and phone are required',
      );
    }

    return this.em.transactional(async (em) => {
      // 1. Check whether a manager already exists
      const existing = await em.findOne(Manager, {
        user: {
          phone,
        },
      });

      if (existing) {
        throw new HttpException(
          'A MANAGER WITH THIS PHONE NUMBER ALREADY EXISTS!',
          HttpStatus.BAD_REQUEST,
        );
      }

      // 2. Check whether the phone belongs to another user
      const existingUser = await em.findOne(User, {
        phone,
      });

      if (existingUser) {
        throw new HttpException(
          'A USER WITH THIS PHONE NUMBER ALREADY EXISTS!',
          HttpStatus.BAD_REQUEST,
        );
      }

      // 3. Create User
      const user = em.create(User, {
        firstName: fname,
        lastName: lname,
        phone,
      });

      // 4. Create Manager
      const manager = em.create(Manager, {
        user,
      });

      // 5. Create Building
      const city = await em.findOne(City, { id: dto.cityId });
      if (!city) {
        throw new NotFoundException('City not found');
      }

      const building = em.create(Building, {
        name: dto.buildingName,
        city,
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
