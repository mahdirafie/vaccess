import { Request } from 'express';
import { RoleEnum } from '../enum/role.enum';

export interface CreateTokens {
  userId: string;
  role: RoleEnum;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AccessTokenPayload {
  sub: string;
  role: RoleEnum;
  type: 'access';
}

export interface AuthenticatedRequest extends Request {
  user: AccessTokenPayload;
}

export interface AuthUser {
  userId: string;
  role: RoleEnum;
}
