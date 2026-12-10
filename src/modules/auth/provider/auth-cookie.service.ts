import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../auth.constants';

@Injectable()
export class AuthCookieService {
  private readonly accessTokenExpireMin: number;
  private readonly refreshTokenExpireDay: number;
  private readonly isProduction: boolean;

  constructor(private readonly configService: ConfigService) {
    this.accessTokenExpireMin = this.configService.getOrThrow<number>(
      'JWT_ACCESS_EXPIRES_IN_MIN',
    );
    this.refreshTokenExpireDay = this.configService.getOrThrow<number>(
      'JWT_REFRESH_EXPIRES_IN_DAY',
    );
    this.isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
  }

  setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...this.baseCookieOptions(),
      maxAge: this.accessTokenExpireMin * 60 * 1_000,
    });

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...this.baseCookieOptions(),
      maxAge: this.refreshTokenExpireDay * 24 * 60 * 60 * 1_000,
    });
  }

  clearAuthCookies(res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, this.baseCookieOptions());
    res.clearCookie(REFRESH_TOKEN_COOKIE, this.baseCookieOptions());
  }

  getAccessToken(req: Request): string | undefined {
    return req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  }

  getRefreshToken(req: Request): string | undefined {
    return req.cookies?.[REFRESH_TOKEN_COOKIE] as string | undefined;
  }

  private baseCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
      path: '/',
    };
  }
}
