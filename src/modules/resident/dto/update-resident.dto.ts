import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class UpdateResidentDTO {
    @IsString()
    @IsNotEmpty()
    @IsOptional()
    fname?: string;

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    lname?: string;

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    phone?: string;
}