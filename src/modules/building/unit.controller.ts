import { Controller, Get, Query } from '@nestjs/common';
import { BuildingService } from './building.service';
import { PersonListQueryDto } from './dto/users-list-query.dto';

@Controller('unit')
export class UnitController {
    constructor(private readonly buildingService: BuildingService) { }

    // ONE API TO GET UNITS BY BUILDING ID ONLY FOR MANAGER.

    // ONE API TO DELETE A UNIT ONLY BY MANAGER.

    // ONE API TO UPDATE A UNIT ONLY BY MANAGER.
}
