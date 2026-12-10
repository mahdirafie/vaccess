import { IsNotEmpty, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestOtpDto {
  @ApiProperty({ example: '09362532122' })
  @IsNotEmpty()
  @IsPhoneNumber('IR')
  phone!: string;
}
