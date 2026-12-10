import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EntityManager } from '@mikro-orm/postgresql';
import { RefreshToken } from '../entities/refresh-token.entity';
import { Building } from '../../building/entities/building.entity';
import { RoleEnum } from '../enum/role.enum';
import {
  AccessTokenPayload,
  CreateTokens,
  TokenPair,
} from '../interface/auth.interface';

@Injectable()
export class TokenService {
  private readonly accessTokenExpireMin: number;
  private readonly refreshTokenExpireDay: number;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly em: EntityManager,
  ) {
    this.accessTokenExpireMin = this.configService.getOrThrow<number>(
      'JWT_ACCESS_EXPIRES_IN_MIN',
    );
    this.refreshTokenExpireDay = this.configService.getOrThrow<number>(
      'JWT_REFRESH_EXPIRES_IN_DAY',
    );
  }

  async createTokens({
    personId,
    role,
    salonId,
  }: CreateTokens): Promise<TokenPair> {
    if (
      (role === RoleEnum.Barber || role === RoleEnum.SalonOwner) &&
      !salonId
    ) {
      throw new BadRequestException('Salon id is required for this role');
    }

    const accessToken = this.createAccessToken({ personId, role, salonId });
    const refreshToken = await this.createAndStoreRefreshToken(
      personId,
      role,
      salonId,
    );

    return { accessToken, refreshToken };
  }

  private createAccessToken({ personId, role, salonId }: CreateTokens): string {
    const payload: AccessTokenPayload = {
      sub: personId,
      role,
      type: 'access',
      ...(salonId ? { salonId } : {}),
    };

    return this.jwtService.sign(payload, {
      expiresIn: this.accessTokenExpireMin * 60,
    });
  }

  private async createAndStoreRefreshToken(
    personId: string,
    role: RoleEnum,
    salonId?: string,
  ): Promise<string> {
    const refreshToken = randomBytes(64).toString('hex');
    const expireAt = new Date(
      Date.now() + this.refreshTokenExpireDay * 24 * 60 * 60 * 1_000,
    );

    const record = this.em.create(RefreshToken, {
      hashedToken: this.hashRefreshToken(refreshToken),
      personId,
      role,
      building: salonId ? this.em.getReference(Building, salonId) : null,
      expireAt,
    });

    await this.em.persistAndFlush(record);

    return refreshToken;
  }

  async findRefreshTokenOrFail(refreshToken: string): Promise<RefreshToken> {
    const record = await this.em.findOne(
      RefreshToken,
      { hashedToken: this.hashRefreshToken(refreshToken) },
      { populate: ['building'] },
    );

    if (!record) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return record;
  }

  async revokeRefreshToken(refreshToken: string): Promise<void> {
    await this.em.nativeDelete(RefreshToken, {
      hashedToken: this.hashRefreshToken(refreshToken),
    });
  }

  async revokeRefreshTokenRecord(record: RefreshToken): Promise<void> {
    await this.em.removeAndFlush(record);
  }

  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
