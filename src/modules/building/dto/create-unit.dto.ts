import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class CreateUnitDTO {
    @IsNumber()
    @IsNotEmpty()
    floor!: number;

    @IsString()
    @IsNotEmpty()
    fname!: string;

    @IsString()
    @IsNotEmpty()
    lname!: string;

    @IsString()
    @IsNotEmpty()
    phone!: string;

    @IsString()
    @IsNotEmpty()
    unitName!: string;

    @IsNumber()
    @IsNotEmpty()
    memberCount!: number;
}