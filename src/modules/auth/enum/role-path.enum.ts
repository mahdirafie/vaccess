import { RoleEnum } from './role.enum';

export enum RolePath {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  RESIDENT = 'RESIDENT',
}

export const ROLE_PATH_TO_ROLE: Record<RolePath, RoleEnum> = {
  [RolePath.ADMIN]: RoleEnum.ADMIN,
  [RolePath.MANAGER]: RoleEnum.MANAGER,
  [RolePath.RESIDENT]: RoleEnum.RESIDENT,
};
