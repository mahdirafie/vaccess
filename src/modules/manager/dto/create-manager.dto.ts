import { IsNotEmpty, IsString } from "class-validator";

export class CreateManagerDTO {
    @IsString()
    @IsNotEmpty()
    fname!: string;

    @IsString()
    @IsNotEmpty()
    lname!: string;

    @IsString()
    @IsNotEmpty()
    phone!: string;
}