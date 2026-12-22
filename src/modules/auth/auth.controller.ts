import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './provider/auth.service';
import { AuthCookieService } from './provider/auth-cookie.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { JwtAuthGuard } from './guards/auth.guard';
import { User } from './decorator/user.decorator';
import { RolePath, ROLE_PATH_TO_ROLE } from './enum/role-path.enum';
import type { AccessTokenPayload } from './interface/auth.interface';
import { Roles } from './decorator/roles.decorator';
import { RoleEnum } from './enum/role.enum';
import { RolesGuard } from './guards/roles.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authCookieService: AuthCookieService,
  ) {}

  @Post(':role/request-otp')
  @ApiParam({
    name: 'role',
    enum: RolePath,
    description: 'Account type requesting the verification code',
  })
  requestOtp(
    @Param('role', new ParseEnumPipe(RolePath)) rolePath: RolePath,
    @Body() dto: RequestOtpDto,
  ) {
    return this.authService.requestOtp(ROLE_PATH_TO_ROLE[rolePath], dto.phone);
  }

  @Post(':role/verify-otp')
  @ApiParam({
    name: 'role',
    enum: RolePath,
    description: 'Account type verifying the code',
  })
  async verifyOtp(
    @Param('role', new ParseEnumPipe(RolePath)) rolePath: RolePath,
    @Body() dto: VerifyOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } =
      await this.authService.verifyOtp(
        ROLE_PATH_TO_ROLE[rolePath],
        dto.phone,
        dto.otp,
      );

    this.authCookieService.setAuthCookies(res, accessToken, refreshToken);

    return { user };
  }

  @Post('refresh-token')
  async refreshToken(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = this.authCookieService.getRefreshToken(req);

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }

    try {
      const {
        accessToken,
        refreshToken: newRefreshToken,
        user,
      } = await this.authService.refreshToken(refreshToken);

      this.authCookieService.setAuthCookies(res, accessToken, newRefreshToken);

      return { user };
    } catch (error) {
      this.authCookieService.clearAuthCookies(res);
      throw error;
    }
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = this.authCookieService.getRefreshToken(req);
    const result = await this.authService.logout(refreshToken);
    this.authCookieService.clearAuthCookies(res);

    return result;
  }

  @Roles(RoleEnum.MANAGER, RoleEnum.RESIDENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('me')
  async me(@User() user: AccessTokenPayload) {
    // TODO: get all the buildings the user is manager or resident in.
    const result = await this.authService.getMe(user.role, user.sub);
    return { result };
  }
}
