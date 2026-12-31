import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { CreateExpenseDto } from "./dto/create-expense.dto";
import { ExpenseService } from "./expense.service";
import { JwtAuthGuard } from "../auth/guards/auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorator/roles.decorator";
import { RoleEnum } from "../auth/enum/role.enum";

@UseGuards(JwtAuthGuard)
@Controller('expense')
export class ExpenseController {
    constructor(private readonly expenseService: ExpenseService) {}

    @Roles(RoleEnum.MANAGER)
    @UseGuards(RolesGuard)
    @Post()
    createExpense(@Body() dto : CreateExpenseDto) {
        return this.expenseService.createExpense(dto);
    }
}