import { Injectable, Inject, forwardRef, NotFoundException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { CartService } from '../cart/cart.service';
import { UpdateOrderStatusDto } from './dto/order.dto';
import { FindAllOrdersQueryDto } from './dto/query.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrderService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => WalletService))
    private walletService: WalletService,
    private cartService: CartService,
  ) {}

  async createOrder(userId: number) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find the cart and its items
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: { include: { product: true } } },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Cart is empty');
      }

      const total = cart.items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
      );

      // 2. Check user's balance
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < total) {
        throw new BadRequestException('Insufficient funds');
      }

      // 3. Check product availability and reduce stock
      for (const item of cart.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.stock < item.quantity) {
          throw new ConflictException(`Not enough stock for product: ${item.product.name}`);
        }

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // 4. Deduct money from user's balance
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: total } },
      });

      // 5. Create order
      const order = await tx.order.create({
        data: {
          userId,
          total,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
        include: { items: true },
      });

      // 6. Clear the cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    });
  }

  async getUserOrders(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancelOrder(userId: number, orderId: number) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find the order and verify user ownership
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.userId !== userId) {
        throw new ForbiddenException('You are not authorized to cancel this order');
      }

      // 2. Check order status
      if (order.status !== 'PENDING') {
        throw new ConflictException('Only pending orders can be cancelled');
      }

      // 3. Refund money to user's balance
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: order.total } },
      });

      // 4. Return items to stock
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      // 5. Update order status to CANCELLED
      const cancelledOrder = await tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });

      return cancelledOrder;
    });
  }

  async updateOrderStatus(orderId: number, { status }: UpdateOrderStatusDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find the order with its items
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { 
          items: true,
          user: true // Include user to verify its existence
        },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      // 2. If status changes to CANCELLED, refund money and return items
      if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
        // 2.1 Refund money to user's balance via WalletService
        await this.walletService.topUp(order.userId, order.total);

        // 2.2 Return items to stock
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      // 3. Update order status
      return tx.order.update({
        where: { id: orderId },
        data: { status },
      });
    });
  }

  async getAllOrders(query: FindAllOrdersQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};
    if (status) {
      where.status = status;
    }

    const include = {
      items: {
        include: {
          product: true,
        },
      },
      user: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
    };

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }
}