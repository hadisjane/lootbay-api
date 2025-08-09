import { Module, forwardRef } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { WalletModule } from '../wallet/wallet.module';
import { CartModule } from '../cart/cart.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => WalletModule),
    forwardRef(() => CartModule)
  ],
  providers: [OrderService],
  controllers: [OrderController],
  exports: [OrderService]
})
export class OrderModule {}
