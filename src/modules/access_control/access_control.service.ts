import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CreateAccessControlDto } from './dto/create-access_control.dto';
import { UpdateAccessControlDto } from './dto/update-access_control.dto';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccessControl } from './entities/access_control.entity';
import { Building } from '../building/entities/building.entity';
import { AccessStatus } from './enums/access_status.enum';
import { SearchAccessUnitsDTO } from './dto/search_access_unit.dto';

@Injectable()
export class AccessControlService {
  constructor(
    private readonly em: EntityManager
  ) { }

  async create(dto: CreateAccessControlDto, buildingId: string) {
    const buildingRef = this.em.getReference(Building, buildingId);
    const existing = await this.em.findOne(AccessControl, {
      phone: dto.phone, building: {
        id: buildingId
      }
    });

    if (existing) {
      throw new HttpException("AN ACCESS CONTROL WITH THIS PHONE NUMBER EXISTS FOR THE BUILDING!", HttpStatus.BAD_REQUEST);
    }

    const accessControl = this.em.create(AccessControl, {
      phone: dto.phone,
      name: dto.name,
      building: buildingRef
    });

    await this.em.persistAndFlush(accessControl);

    return accessControl;
  }

  async findAllByBuildingId(buildingId: string) {
    return await this.em.find(AccessControl, { building: { id: buildingId } });
  }

  findOne(id: number) {
    return `This action returns a #${id} accessControl`;
  }

  async update(id: string, updateAccessControlDto: UpdateAccessControlDto, userId: string) {
    const accessControl = await this.checkOwnerShip(id, userId);

    this.em.assign(accessControl, updateAccessControlDto);

    await this.em.flush();
  }

  async remove(id: string, userId: string) {
    const accessControl = await this.checkOwnerShip(id, userId);

    await this.em.removeAndFlush(accessControl);
  }

  private async checkOwnerShip(accessControlId: string, userId: string) {
    const accessControl = await this.em.findOne(AccessControl, {
      id: accessControlId, building: {
        managers: {
          id: userId
        }
      }
    });

    if (!accessControl) {
      throw new HttpException("ACCESS CONTROL NOT FOUND!", HttpStatus.NOT_FOUND);
    }

    return accessControl;
  }

  async getAllUnitsWithStatus(query: SearchAccessUnitsDTO) {
    
  }
}
