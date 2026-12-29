import { Controller, Get, Query } from '@nestjs/common';
import { AccessControlService } from './access_control.service';
import { AccessStatus } from './enums/access_status.enum';
import { SearchAccessUnitsDTO } from './dto/search_access_unit.dto';

@Controller('access-unit')
export class AccessUnitController {
    constructor(private readonly accessControlService: AccessControlService) {}

    @Get()
    getAllUnitsWithStatus(@Query() query: SearchAccessUnitsDTO) {
        return this.accessControlService.getAllUnitsWithStatus(query)
    }
}
