import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Building } from './entities/building.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserRepository } from './user.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';

@Module({
  imports: [MikroOrmModule.forFeature([Building])],
  controllers: [UserController],
  providers: [UserRepository, UserService, AuthCookieService],
})
export class UserModule {}
