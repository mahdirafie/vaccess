import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RequestOtpDto } from './request-otp.dto';

export class VerifyOtpDto extends RequestOtpDto {
  @ApiProperty({ example: '12345' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{5}$/)
  otp!: string;
}
