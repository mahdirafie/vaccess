import { createHmac } from 'node:crypto';
import { BadRequestException, HttpException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RoleEnum } from '../enum/role.enum';
import { Otp } from '../entities/otp.entity';
import { Admin } from '../../admin/entities/admin.entity';

jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

jest.mock('@nestjs/axios', () => ({
  HttpService: class HttpService {},
}));

jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

describe('AuthService', () => {
  const jwtSecret = 'test-secret';
  const configValues: Record<string, string | number> = {
    NODE_ENV: 'development',
    OTP_EXPIRE_SECONDS: 120,
    OTP_MAX_ATTEMPTS: 3,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
    JWT_SECRET: jwtSecret,
  };

  let service: AuthService;
  let otpRecord: Otp | null;
  let em: {
    findOne: jest.MockedFunction<(entity: unknown) => Promise<unknown>>;
    create: jest.MockedFunction<
      (entity: unknown, data: Record<string, unknown>) => unknown
    >;
    persist: jest.Mock;
    flush: jest.MockedFunction<() => Promise<void>>;
    removeAndFlush: jest.MockedFunction<(entity: unknown) => Promise<void>>;
  };
  let smsService: {
    sendOtp: jest.MockedFunction<(phone: string, otp: string) => Promise<void>>;
  };
  let tokenService: {
    createTokens: jest.Mock;
    findRefreshTokenOrFail: jest.Mock;
    revokeRefreshTokenRecord: jest.Mock;
    revokeRefreshToken: jest.Mock;
  };

  const hashOtp = (otp: string) =>
    createHmac('sha256', jwtSecret).update(otp).digest('hex');

  const buildOtp = (overrides: Partial<Otp> = {}): Otp => ({
    id: 'otp-1',
    createdAt: new Date(),
    role: RoleEnum.Admin,
    phone: '09121234567',
    otpHash: hashOtp('12345'),
    retryCount: 0,
    expireAt: new Date(Date.now() + 60_000),
    lastSentAt: new Date(),
    ...overrides,
  });

  beforeEach(() => {
    otpRecord = null;

    em = {
      findOne: jest.fn((entity: unknown) => {
        if (entity === Admin) {
          return Promise.resolve({ id: 'admin-1' });
        }
        if (entity === Otp) {
          return Promise.resolve(otpRecord);
        }
        return Promise.resolve(null);
      }),
      create: jest.fn((_entity: unknown, data: Record<string, unknown>) => ({
        ...data,
      })),
      persist: jest.fn(),
      flush: jest.fn().mockResolvedValue(undefined),
      removeAndFlush: jest.fn().mockResolvedValue(undefined),
    };

    smsService = { sendOtp: jest.fn().mockResolvedValue(undefined) };

    tokenService = {
      createTokens: jest.fn().mockResolvedValue({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      }),
      findRefreshTokenOrFail: jest.fn(),
      revokeRefreshTokenRecord: jest.fn().mockResolvedValue(undefined),
      revokeRefreshToken: jest.fn().mockResolvedValue(undefined),
    };

    service = new AuthService(
      { normalizePhone: (phone: string) => phone },
      em as never,
      {
        get: (key: string, defaultValue?: unknown) =>
          configValues[key] ?? defaultValue,
        getOrThrow: (key: string) => configValues[key],
      } as never,
      smsService as never,
      tokenService as never,
    );
  });

  describe('requestOtp', () => {
    it('does not reveal whether an account exists', async () => {
      em.findOne.mockResolvedValue(null);

      const result = await service.requestOtp(RoleEnum.Admin, '09121234567');

      expect(result.message).toContain('If an account exists');
      expect(smsService.sendOtp).not.toHaveBeenCalled();
      expect(em.create).not.toHaveBeenCalled();
    });

    it('stores a hashed code, skips SMS and returns it in development', async () => {
      const result = await service.requestOtp(RoleEnum.Admin, '09121234567');

      expect(em.create).toHaveBeenCalledWith(
        Otp,
        expect.objectContaining({
          phone: '09121234567',
          role: RoleEnum.Admin,
        }),
      );

      const stored = em.create.mock.calls[0][1];

      expect(smsService.sendOtp).not.toHaveBeenCalled();
      expect(typeof result.otp).toBe('string');
      expect(stored.otpHash).toBe(hashOtp(result.otp as string));
    });

    it('sends the code via SMS and hides it in production', async () => {
      const productionService = new AuthService(
        { normalizePhone: (phone: string) => phone },
        em as never,
        {
          get: (key: string, defaultValue?: unknown) =>
            ({ ...configValues, NODE_ENV: 'production' })[key] ?? defaultValue,
          getOrThrow: (key: string) => configValues[key],
        } as never,
        smsService as never,
        tokenService as never,
      );

      const result = await productionService.requestOtp(
        RoleEnum.Admin,
        '09121234567',
      );

      const stored = em.create.mock.calls[0][1];
      const sentCode = smsService.sendOtp.mock.calls[0][1];

      expect(stored.otpHash).toBe(hashOtp(sentCode));
      expect(result).not.toHaveProperty('otp');
    });

    it('enforces the resend cooldown', async () => {
      otpRecord = buildOtp({ lastSentAt: new Date() });

      await expect(
        service.requestOtp(RoleEnum.Admin, '09121234567'),
      ).rejects.toBeInstanceOf(HttpException);

      expect(smsService.sendOtp).not.toHaveBeenCalled();
    });
  });

  describe('verifyOtp', () => {
    it('logs the user in with a valid code', async () => {
      otpRecord = buildOtp();

      const result = await service.verifyOtp(
        RoleEnum.Admin,
        '09121234567',
        '12345',
      );

      expect(em.removeAndFlush).toHaveBeenCalledWith(otpRecord);
      expect(tokenService.createTokens).toHaveBeenCalledWith({
        personId: 'admin-1',
        role: RoleEnum.Admin,
        salonId: undefined,
      });
      expect(result.user).toEqual({
        id: 'admin-1',
        role: RoleEnum.Admin,
      });
      expect(result.accessToken).toBe('access-token');
    });

    it('rejects a wrong code and counts the attempt', async () => {
      otpRecord = buildOtp();

      await expect(
        service.verifyOtp(RoleEnum.Admin, '09121234567', '00000'),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(otpRecord.retryCount).toBe(1);
      expect(em.flush).toHaveBeenCalled();
      expect(tokenService.createTokens).not.toHaveBeenCalled();
    });

    it('deletes an expired code', async () => {
      otpRecord = buildOtp({ expireAt: new Date(Date.now() - 1) });

      await expect(
        service.verifyOtp(RoleEnum.Admin, '09121234567', '12345'),
      ).rejects.toThrow('expired');

      expect(em.removeAndFlush).toHaveBeenCalledWith(otpRecord);
    });
  });

  describe('refreshToken', () => {
    it('rotates the refresh token', async () => {
      const storedToken = {
        personId: 'admin-1',
        role: RoleEnum.Admin,
        expireAt: new Date(Date.now() + 60_000),
      };
      tokenService.findRefreshTokenOrFail.mockResolvedValue(storedToken);

      const result = await service.refreshToken('old-refresh-token');

      expect(tokenService.createTokens).toHaveBeenCalledWith({
        personId: 'admin-1',
        role: RoleEnum.Admin,
        salonId: undefined,
      });
      expect(tokenService.revokeRefreshTokenRecord).toHaveBeenCalledWith(
        storedToken,
      );
      expect(result.user).toEqual({
        id: 'admin-1',
        role: RoleEnum.Admin,
      });
    });
  });
});
