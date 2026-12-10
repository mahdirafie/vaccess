import { RoleEnum } from './role.enum';

export enum RolePath {
  Admin = 'admin',
  Barber = 'barber',
  SalonOwner = 'salon-owner',
  User = 'user',
}

export const ROLE_PATH_TO_ROLE: Record<RolePath, RoleEnum> = {
  [RolePath.Admin]: RoleEnum.Admin,
  [RolePath.Barber]: RoleEnum.Barber,
  [RolePath.SalonOwner]: RoleEnum.SalonOwner,
  [RolePath.User]: RoleEnum.User,
};
