import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class UpdateUnitDTO {
    @IsString()
    @IsNotEmpty()
    name!: string;

    @IsNumber()
    @IsNotEmpty()
    floor!: number;
}