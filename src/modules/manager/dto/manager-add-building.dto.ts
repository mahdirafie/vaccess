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
  cityId!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  floorCount!: number;

  @IsString()
  @IsOptional()
  address?: string;
}
