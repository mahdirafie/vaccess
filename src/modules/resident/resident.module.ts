import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { ResidentService } from './resident.service';
import { ResidentController } from './resident.controller';
import { ResidentRepository } from './resident.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';
import { Resident } from './entities/resident.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Resident])],
  controllers: [ResidentController],
  providers: [ResidentRepository, ResidentService, AuthCookieService],
})
export class ResidentModule {}
