import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { SalonOwner } from './entities/salon-owner.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserRepository } from './user.repository';
import { AuthCookieService } from '../auth/provider/auth-cookie.service';

@Module({
  imports: [MikroOrmModule.forFeature([SalonOwner])],
  controllers: [UserController],
  providers: [UserRepository, UserService, AuthCookieService],
})
export class UserModule {}
