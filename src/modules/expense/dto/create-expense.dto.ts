import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateExpenseDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  amount!: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  images?: string[];

  @Type(() => Date)
  @IsDate()
  @IsOptional()
  expensedAt?: Date;
}
