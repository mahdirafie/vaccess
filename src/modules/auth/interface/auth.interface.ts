import { Request } from 'express';
import { RoleEnum } from '../enum/role.enum';

export interface CreateTokens {
  personId: string;
  role: RoleEnum;
  salonId?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AccessTokenPayload {
  sub: string;
  role: RoleEnum;
  salonId?: string;
  type: 'access';
}

export interface AuthenticatedRequest extends Request {
  user: AccessTokenPayload;
}

export interface AuthUser {
  id: string;
  role: RoleEnum;
  salonId?: string;
}
