import { Type } from "class-transformer";
import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class AddResidencyDTO {
    @IsString()
    @IsOptional()
    unitId!: string;
    
    @IsString()
    @IsOptional()
    fname!: string;
    
    @IsString()
    @IsOptional()
    lname!:string;

    @IsString()
    @IsOptional()
    phone!:string;

    @Type(() => Number)
    @IsNumber()
    @IsNotEmpty()
    memberCount!: number;
}