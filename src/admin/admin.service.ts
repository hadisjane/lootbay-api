import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProductService } from '../product/product.service';
import { OrderService } from '../order/order.service';
import { UserService } from '../user/user.service';

@Injectable()
export class AdminService {
    constructor(
        private prisma: PrismaService,
        public readonly productService: ProductService,
        @Inject(forwardRef(() => OrderService))
        public readonly orderService: OrderService,
        public readonly userService: UserService
    ) {}

    async getStats() {
        const [userCount, orderCount, productCount, totalRevenue] = await this.prisma.$transaction([
            this.prisma.user.count(),
            this.prisma.order.count(),
            this.prisma.product.count(),
            this.prisma.order.aggregate({
                _sum: {
                    total: true,
                },
                where: {
                    status: 'COMPLETED'
                }
            })
        ]);

        return {
            users: userCount,
            orders: orderCount,
            products: productCount,
            revenue: totalRevenue._sum.total || 0
        };
    }
    
    async updateOrderStatus(orderId: number, dto: any) {
        // This will now use the transaction-based updateOrderStatus from OrderService
        return this.orderService.updateOrderStatus(orderId, dto);
    }
}
