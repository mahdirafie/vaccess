import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class ManagerBuildingDTO {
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
    buildingName!: string;

    @IsString()
    @IsNotEmpty()
    city!: string;

    @IsString()
    @IsNotEmpty()
    provice!: string;

    @IsNumber()
    @IsNotEmpty()
    floorCount!: number;

    @IsString()
    @IsOptional()
    address?: string;
}