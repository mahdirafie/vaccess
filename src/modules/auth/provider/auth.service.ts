import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { EntityManager } from '@mikro-orm/postgresql';
import { ConfigService } from '@nestjs/config';
import { UtilService } from '../../util/util.service';
import { SmsService } from '../../notification/sms.service';
import { TokenService } from './token.service';
import { Otp } from '../entities/otp.entity';
import { RoleEnum } from '../enum/role.enum';
import { User } from '../../user/entities/user.entity';
import { Admin } from '../../admin/entities/admin.entity';
import { Barber } from '../../resident/entities/resident.entity';
import { SalonOwner } from '../../manager/entities/manager.entity';
import { AuthUser } from '../interface/auth.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly otpExpireSeconds: number;
  private readonly maxAttempts: number;
  private readonly resendCooldownSeconds: number;
  private readonly otpSecret: string;
  private readonly isDevelopment: boolean;

  private static readonly OTP_REQUEST_MESSAGE =
    'If an account exists for this phone number, a verification code has been sent.';

  constructor(
    private readonly utilService: UtilService,
    private readonly em: EntityManager,
    private readonly configService: ConfigService,
    private readonly smsService: SmsService,
    private readonly tokenService: TokenService,
  ) {
    this.otpExpireSeconds =
      this.configService.getOrThrow<number>('OTP_EXPIRE_SECONDS');
    this.maxAttempts =
      this.configService.getOrThrow<number>('OTP_MAX_ATTEMPTS');
    this.resendCooldownSeconds = this.configService.getOrThrow<number>(
      'OTP_RESEND_COOLDOWN_SECONDS',
    );
    this.otpSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    this.isDevelopment =
      this.configService.get<string>('NODE_ENV', 'development') ===
      'development';
  }

  async requestOtp(role: RoleEnum, phone: string) {
    const normalizedPhone = this.utilService.normalizePhone(phone);
    const person = await this.findPersonByRole(role, {
      phone: normalizedPhone,
    });

    // Do not reveal whether an account exists for this phone number.
    if (!person) {
      this.logger.warn(`OTP requested for an unregistered ${role} account`);
      return this.otpRequestResponse();
    }

    const now = new Date();
    const existingOtp = await this.em.findOne(Otp, {
      phone: normalizedPhone,
      role,
    });

    if (
      existingOtp?.lastSentAt &&
      now.getTime() - existingOtp.lastSentAt.getTime() <
        this.resendCooldownSeconds * 1_000
    ) {
      throw new HttpException(
        'Please wait before requesting another verification code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = this.generateOtpCode();
    const expireAt = new Date(now.getTime() + this.otpExpireSeconds * 1_000);

    let otpRecord: Otp;
    if (existingOtp) {
      existingOtp.otpHash = this.hashOtp(otp);
      existingOtp.expireAt = expireAt;
      existingOtp.retryCount = 0;
      existingOtp.lastSentAt = now;
      otpRecord = existingOtp;
    } else {
      otpRecord = this.em.create(Otp, {
        phone: normalizedPhone,
        role,
        otpHash: this.hashOtp(otp),
        expireAt,
        lastSentAt: now,
      });
      this.em.persist(otpRecord);
    }

    await this.em.flush();

    if (this.isDevelopment) {
      // SMS delivery is skipped in development mode; the code is returned in
      // the response instead so it can be used without a real phone number.
      this.logger.debug(`Development OTP for ${normalizedPhone}: ${otp}`);
    } else {
      try {
        await this.smsService.sendOtp(normalizedPhone, otp);
      } catch (error) {
        await this.em.removeAndFlush(otpRecord).catch(() => undefined);
        throw error;
      }
    }

    return this.otpRequestResponse(this.isDevelopment ? otp : undefined);
  }

  async verifyOtp(role: RoleEnum, phone: string, otp: string) {
    const normalizedPhone = this.utilService.normalizePhone(phone);
    const person = await this.findPersonByRole(role, {
      phone: normalizedPhone,
    });

    if (!person) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    await this.consumeOtp(normalizedPhone, role, otp);

    const tokens = await this.tokenService.createTokens({
      personId: person.id,
      role,
      salonId: person.salonId,
    });

    return { ...tokens, user: person };
  }

  async refreshToken(refreshToken: string) {
    const storedToken =
      await this.tokenService.findRefreshTokenOrFail(refreshToken);

    if (storedToken.expireAt.getTime() <= Date.now()) {
      await this.tokenService.revokeRefreshTokenRecord(storedToken);
      throw new UnauthorizedException('Refresh token has expired');
    }

    const person = await this.findPersonByRole(storedToken.role, {
      id: storedToken.personId,
    });

    if (!person) {
      await this.tokenService.revokeRefreshTokenRecord(storedToken);
      throw new UnauthorizedException('Account no longer exists');
    }

    const tokens = await this.tokenService.createTokens({
      personId: person.id,
      role: person.role,
      salonId: person.salonId,
    });

    // Rotate: the old refresh token can not be used again.
    await this.tokenService.revokeRefreshTokenRecord(storedToken);

    return { ...tokens, user: person };
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.tokenService.revokeRefreshToken(refreshToken);
    }

    return { message: 'Logged out successfully' };
  }

  private async consumeOtp(phone: string, role: RoleEnum, otp: string) {
    const otpRecord = await this.em.findOne(Otp, { phone, role });

    if (!otpRecord) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    if (otpRecord.expireAt.getTime() <= Date.now()) {
      await this.em.removeAndFlush(otpRecord);
      throw new BadRequestException(
        'Verification code has expired. Request a new one.',
      );
    }

    if (otpRecord.retryCount >= this.maxAttempts) {
      await this.em.removeAndFlush(otpRecord);
      throw new BadRequestException(
        'Too many invalid attempts. Request a new code.',
      );
    }

    if (!this.otpMatches(otp, otpRecord.otpHash)) {
      otpRecord.retryCount += 1;

      if (otpRecord.retryCount >= this.maxAttempts) {
        await this.em.removeAndFlush(otpRecord);
        throw new BadRequestException(
          'Too many invalid attempts. Request a new code.',
        );
      }

      await this.em.flush();
      throw new BadRequestException('Invalid verification code');
    }

    await this.em.removeAndFlush(otpRecord);
  }

  private async findPersonByRole(
    role: RoleEnum,
    identifier: { phone: string } | { id: string },
  ): Promise<AuthUser | null> {
    switch (role) {
      case RoleEnum.Admin: {
        const admin = await this.em.findOne(Admin, identifier);
        return admin ? { id: admin.id, role } : null;
      }
      case RoleEnum.Barber: {
        const barber = await this.em.findOne(Barber, identifier, {
          populate: ['building'],
        });
        if (!barber) {
          return null;
        }
        if (!barber.building) {
          throw new BadRequestException(
            'Barber account is not linked to a building',
          );
        }
        return { id: barber.id, role, salonId: barber.building.id };
      }
      case RoleEnum.SalonOwner: {
        const owner = await this.em.findOne(SalonOwner, identifier, {
          populate: ['building'],
        });
        if (!owner) {
          return null;
        }
        if (!owner.building) {
          throw new BadRequestException(
            'Manager account is not linked to a building',
          );
        }
        return { id: owner.id, role, salonId: owner.building.id };
      }
      case RoleEnum.User: {
        const user = await this.em.findOne(User, identifier);
        return user ? { id: user.id, role } : null;
      }
      default:
        return null;
    }
  }

  private generateOtpCode(): string {
    return randomInt(0, 100_000).toString().padStart(5, '0');
  }

  private hashOtp(otp: string): string {
    return createHmac('sha256', this.otpSecret).update(otp).digest('hex');
  }

  private otpMatches(otp: string, otpHash: string): boolean {
    const expected = Buffer.from(this.hashOtp(otp), 'hex');
    const actual = Buffer.from(otpHash, 'hex');

    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }

  private otpRequestResponse(otp?: string) {
    return {
      message: AuthService.OTP_REQUEST_MESSAGE,
      expiresInSeconds: this.otpExpireSeconds,
      ...(otp ? { otp } : {}),
    };
  }
}
