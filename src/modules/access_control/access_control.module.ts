import { Module } from '@nestjs/common';
import { AccessControlService } from './access_control.service';
import { AccessControlController } from './access_control.controller';
import { AccessUnitController } from './access_unit.controller';

@Module({
  controllers: [AccessControlController, AccessUnitController],
  providers: [AccessControlService],
})
export class AccessControlModule {}
