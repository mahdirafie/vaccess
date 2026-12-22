import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class ManagerAddBuildingDto {
  @IsString()
  @IsNotEmpty()
  buildingName!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsNotEmpty()
  provice!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  floorCount!: number;

  @IsString()
  @IsOptional()
  address?: string;
}
