import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { FindAllUsersQueryDto } from './dto/query.dto';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);
  
  constructor(private prisma: PrismaService) {}

  async findByUsername(username: string | undefined) {
    if (!username || typeof username !== 'string' || username.trim() === '') {
      this.logger.warn('[findByUsername] Invalid or empty username provided');
      return null;
    }

    this.logger.debug(`[findByUsername] Looking up user: ${username}`);
    
    try {
      const user = await this.prisma.user.findUnique({ 
        where: { username } 
      });
      
      if (user) {
        this.logger.debug(`[findByUsername] Found user: ${user.id} (${user.email})`);
      } else {
        this.logger.warn(`[findByUsername] User not found: ${username}`);
      }
      
      return user;
    } catch (error) {
      this.logger.error(`[findByUsername] Error finding user ${username}: ${error.message}`, error.stack);
      throw error;
    }
  }
async findProfileById(userId: number) {
    this.logger.debug(`[findProfileById] Looking up profile for user ID: ${userId}`);
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        balance: true,
      },
    });

    if (!user) {
      this.logger.warn(`[findProfileById] User not found: ${userId}`);
      return null;
    }

    this.logger.debug(`[findProfileById] Found profile for user: ${user.id}`);
    return user;
  }

  async create(dto: CreateUserDto) {
    if (!dto.password) {
      this.logger.error('Password is required for user creation');
      throw new Error('Password is required');
    }
    
    try {
      const hashedPassword = await this.hashPassword(dto.password);
      
      // Use a transaction to ensure both user and cart are created atomically
      return await this.prisma.$transaction(async (prisma) => {
        // Create the user
        const user = await prisma.user.create({
          data: {
            username: dto.username,
            email: dto.email,
            password: hashedPassword,
            role: dto.role || 'USER',
          },
        });
        
        // Create a cart for the new user
        await prisma.cart.create({
          data: {
            userId: user.id,
          },
        });
        
        this.logger.log(`Successfully created user ${user.id} with a new cart`);
        return user;
      });
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async hashPassword(password: string): Promise<string> {
    if (!password) {
      throw new Error('Password is required for hashing');
    }
    try {
      const salt = await bcrypt.genSalt(10);
      return await bcrypt.hash(password, salt);
    } catch (error) {
      this.logger.error(`Error hashing password: ${error.message}`, error.stack);
      throw error;
    }
  }
  
  async findAll(query: FindAllUsersQueryDto) {
    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where = {}; // Can be extended with search/filter later

    const select = {
      id: true,
      username: true,
      email: true,
      role: true,
      balance: true,
      createdAt: true,
      updatedAt: true,
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }
}