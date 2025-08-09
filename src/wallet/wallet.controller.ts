import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { AuthGuard } from '@nestjs/passport';
import { UserDecorator } from '../auth/decorators/user.decorator';
import { TopUpDto, WithdrawDto } from './dto/wallet.dto';

@Controller('wallet')
@UseGuards(AuthGuard('jwt'))
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Post('topup')
  async topUp(@UserDecorator('id') userId: number, @Body() dto: TopUpDto) {
    await this.walletService.topUp(userId, dto.amount);
    return { message: `Your balance has been topped up.` };
  }

  @Get('balance')
  async getBalance(@UserDecorator('id') userId: number) {
    return this.walletService.getBalance(userId);
  }
  
  @Post('withdraw')
  async withdraw(@UserDecorator('id') userId: number, @Body() dto: WithdrawDto) {
    await this.walletService.withdraw(userId, dto.amount);
    return { message: `Your balance has been withdrawn.` };
  }
}
