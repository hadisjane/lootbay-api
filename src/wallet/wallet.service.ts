import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Define the type for user with balance
type UserWithBalance = {
  balance: number;
};

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  // Top up wallet
  async topUp(userId: number, amount: number): Promise<{ balance: number }> {
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: {
          balance: {
            increment: amount,
          },
          updatedAt: new Date(),
        },
        select: {
          balance: true,
        },
      });

      return { balance: updatedUser.balance };
    } catch (error) {
      console.error('TopUp Error →', error); 
      throw error; 
    }
  }

  // Get balance
  async getBalance(userId: number): Promise<{ balance: number }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        balance: true,
      },
    }) as UserWithBalance | null;

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return { balance: user.balance };
  }
    
  async withdraw(userId: number, amount: number): Promise<{ balance: number }> {
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }
    
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, balance: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.balance < amount) {
        throw new Error('Insufficient funds');
      }

      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: {
          balance: {
            decrement: amount,
          },
          updatedAt: new Date(),
        },
        select: {
          balance: true,
        },
      });

      return { balance: updatedUser.balance };
    } catch (error) {
      console.error('Withdraw Error →', error); 
      throw error; 
    }
    
  }    
} 