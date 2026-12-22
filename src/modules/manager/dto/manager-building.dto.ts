import { Type } from "class-transformer";
import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class ManagerBuildingDTO {
    @IsString()
    @IsOptional()
    fname?: string;

    @IsString()
    @IsOptional()
    lname?: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsString()
    @IsNotEmpty()
    buildingName!: string;

    @IsString()
    @IsNotEmpty()
    city!: string;

    @IsString()
    @IsNotEmpty()
    provice!: string;

    @Type(() => Number)
    @IsNumber()
    @IsNotEmpty()
    floorCount!: number;

    @IsString()
    @IsOptional()
    address?: string;
}