import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AuthService } from './provider/auth.service';
import { AuthController } from './auth.controller';
import { Otp } from './entities/otp.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { NotificationModule } from '../notification/notification.module';
import { TokenService } from './provider/token.service';
import { AuthCookieService } from './provider/auth-cookie.service';
import { JwtAuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { User } from '../user/entities/user.entity';
import { Admin } from '../admin/entities/admin.entity';
import { Barber } from '../barber/entities/barber.entity';
import { SalonOwner } from '../salon-owner/entities/salon-owner.entity';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    AuthCookieService,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    AuthService,
    TokenService,
    AuthCookieService,
    JwtAuthGuard,
    RolesGuard,
  ],
  imports: [
    NotificationModule,
    MikroOrmModule.forFeature([
      Otp,
      RefreshToken,
      User,
      Admin,
      Barber,
      SalonOwner,
    ]),
  ],
})
export class AuthModule {}
