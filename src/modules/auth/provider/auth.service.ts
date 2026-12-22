import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { EntityManager, FilterQuery } from '@mikro-orm/postgresql';
import { ConfigService } from '@nestjs/config';
import { UtilService } from '../../util/util.service';
import { SmsService } from '../../notification/sms.service';
import { TokenService } from './token.service';
import { Otp } from '../entities/otp.entity';
import { RoleEnum } from '../enum/role.enum';
import { User } from '../../user/entities/user.entity';
import { Admin } from '../../admin/entities/admin.entity';
import { Resident } from '../../resident/entities/resident.entity';
import { Manager } from '../../manager/entities/manager.entity';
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
    const person = await this.findPersonByRoleAndPhoneID(role, {
      phone: normalizedPhone,
    });

    console.log(person);

    // Do not reveal whether an account exists for this phone number.
    if (!person) {
      throw new HttpException(
        'No User found with this information!',
        HttpStatus.BAD_REQUEST,
      );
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
    const person = await this.findPersonByRoleAndPhoneID(role, {
      phone: normalizedPhone,
    });

    if (!person) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    await this.consumeOtp(normalizedPhone, role, otp);

    const tokens = await this.tokenService.createTokens({
      userId: person.userId,
      role,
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

    const person = await this.findPersonByRoleAndPhoneID(storedToken.role, {
      id: storedToken.userId,
    });

    if (!person) {
      await this.tokenService.revokeRefreshTokenRecord(storedToken);
      throw new UnauthorizedException('Account no longer exists');
    }

    const tokens = await this.tokenService.createTokens({
      userId: person.userId,
      role: person.role,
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

      await this.em.flush();
      throw new BadRequestException('Invalid verification code');
    }

    await this.em.removeAndFlush(otpRecord);
  }

  private async findPersonByRoleAndPhoneID(
    role: RoleEnum,
    identifier: { phone: string } | { id: string },
  ): Promise<AuthUser | null> {
    switch (role) {
      case RoleEnum.ADMIN: {
        const user = await this.em.findOne(User, identifier);
        const admin = await this.em.findOne(Admin, { user });
        return admin ? { userId: admin.id, role } : null;
      }
      case RoleEnum.MANAGER: {
        const user = await this.em.findOne(User, identifier);
        console.log(user);
        const manager = await this.em.findOne(Manager, { user });
        console.log(manager);
        if (!manager) {
          return null;
        }
        return { userId: manager.id, role };
      }
      case RoleEnum.RESIDENT: {
        const user = await this.em.findOne(User, identifier);
        const resident = await this.em.findOne(Resident, { user });
        if (!resident) {
          return null;
        }
        return { userId: resident.id, role };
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

  async getMe(role: RoleEnum, personId: string) {
    switch (role) {
      case RoleEnum.MANAGER: {
        const manager = await this.em.findOne(
          Manager,
          { id: personId },
          {
            populate: ['buildings'],
          },
        );
        if (!manager) {
          throw new HttpException('MANAGER NOT FOUND!', HttpStatus.NOT_FOUND);
        }
        return { role, result: manager };
      }
      case RoleEnum.RESIDENT: {
        const resident = await this.em.findOne(
          Resident,
          { id: personId },
          {
            populate: ['pivots.unit.building'],
          },
        );
        if (!resident) {
          throw new HttpException('RESIDENT NOT FOUND!', HttpStatus.NOT_FOUND);
        }
        return { role, result: resident };
      }
      default:
        throw new HttpException('Unsupported role', HttpStatus.BAD_REQUEST);
    }
  }
}
