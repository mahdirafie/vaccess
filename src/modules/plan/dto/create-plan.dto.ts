import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class CreatePlanDto {
  @ApiProperty({ example: 'Basic' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: 100000 })
  @IsInt()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(1)
  maxBarbers!: number;

  @ApiProperty({
    example: 6,
    description: 'Plan duration in months. Use 0 for short trial plans (e.g. 7 days).',
  })
  @IsInt()
  @Min(0)
  months!: number;

  @ApiProperty({ example: ['Feature 1', 'Feature 2'], type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  descriptions!: string[];
}
