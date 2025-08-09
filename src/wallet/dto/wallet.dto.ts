import { IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class TopUpDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'amount must be a number conforming to the specified constraints' })
  @Min(1, { message: 'Amount must be greater than 0' })
  amount: number;
}

export class WithdrawDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'amount must be a number conforming to the specified constraints' })
  @Min(1, { message: 'Amount must be greater than 0' })
  amount: number;
}
