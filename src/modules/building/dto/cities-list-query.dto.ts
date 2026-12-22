import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CitiesListQueryDto {
  @ApiProperty({
    description: 'Province ULID',
    minLength: 26,
    maxLength: 26,
    example: '01HZQZQZQZQZQZQZQZQZQZQZ',
  })
  @IsString()
  @IsNotEmpty()
  @Length(26, 26)
  provinceId!: string;
}