import { IsEnum, IsOptional, IsString } from "class-validator";
import { AccessStatus } from "../enums/access_status.enum";

export class SearchAccessUnitsDTO {
    @IsOptional()
    @IsEnum(AccessStatus)
    status?: AccessStatus;

    @IsOptional()
    @IsString()
    searchTerm?: string;
}