import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateAccessControlDto {
    @IsString()
    @IsNotEmpty()
    @Matches(/^09\d{9}$/, {
        message: 'Phone number must be a valid Iranian mobile number',
    })
    phone!: string;

    @IsString()
    @IsNotEmpty()
    name!: string;
}