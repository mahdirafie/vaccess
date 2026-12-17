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
// import { RoleEnum } from '../enum/role.enum';
import {
  AccessTokenPayload,
  CreateTokens,
  TokenPair,
} from '../interface/auth.interface';
import { RoleEnum } from '../enum/role.enum';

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
    userId,
    role,
  }: CreateTokens): Promise<TokenPair> {

    const accessToken = this.createAccessToken({ userId, role });
    const refreshToken = await this.createAndStoreRefreshToken(
      userId,
      role,
    );

    return { accessToken, refreshToken };
  }

  private createAccessToken({ userId, role }: CreateTokens): string {
    const payload: AccessTokenPayload = {
      sub: userId,
      role,
      type: 'access',
    };

    return this.jwtService.sign(payload, {
      expiresIn: this.accessTokenExpireMin * 60,
    });
  }

  private async createAndStoreRefreshToken(
    userId: string,
    role: RoleEnum,
  ): Promise<string> {
    const refreshToken = randomBytes(64).toString('hex');
    const expireAt = new Date(
      Date.now() + this.refreshTokenExpireDay * 24 * 60 * 60 * 1_000,
    );

    const record = this.em.create(RefreshToken, {
      hashedToken: this.hashRefreshToken(refreshToken),
      userId,
      role,
      expireAt,
    });

    await this.em.persistAndFlush(record);

    return refreshToken;
  }

  async findRefreshTokenOrFail(refreshToken: string): Promise<RefreshToken> {
    const record = await this.em.findOne(
      RefreshToken,
      { hashedToken: this.hashRefreshToken(refreshToken) },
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
