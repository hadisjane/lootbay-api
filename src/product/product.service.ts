import { Injectable } from '@nestjs/common';
import { Prisma, ProductType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { ProductNotFoundException } from '../common/exceptions/product-not-found.exception';
import { FindAllProductsQueryDto } from './dto/query.dto';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: FindAllProductsQueryDto) {
    const { page = 1, limit = 10, search, type, includeInactive } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (type) {
      where.type = type;
    }

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
  const product = await this.prisma.product.findUnique({ 
    where: { 
      id,
      isActive: true 
    } 
  });
  if (!product) {
    throw new ProductNotFoundException(id);
  }
  return product;
}

async create(dto: CreateProductDto) {
  return this.prisma.product.create({ data: dto });
}

async update(id: number, dto: UpdateProductDto) {
  const existingProduct = await this.prisma.product.findUnique({
    where: { id },
  });

  if (!existingProduct) {
    throw new ProductNotFoundException(id);
  }

  const updateData: any = {};

  if (dto.name !== undefined) updateData.name = dto.name;
  if (dto.description !== undefined) updateData.description = dto.description;
  if (dto.price !== undefined) updateData.price = dto.price;
  if (dto.imageUrl !== undefined) updateData.imageUrl = dto.imageUrl;
  if (dto.type !== undefined) updateData.type = dto.type;
  if (dto.stock !== undefined) updateData.stock = dto.stock;
  if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

  if (Object.keys(updateData).length === 0) {
    return existingProduct;
  }
  return this.prisma.product.update({
    where: { id },
    data: updateData,
  });
}

async remove(id: number) {
  const existingProduct = await this.prisma.product.findUnique({
    where: { id },
  });

  if (!existingProduct) {
    throw new ProductNotFoundException(id);
  }

  return this.prisma.product.update({
    where: { id },
    data: { isActive: false },
  });
}

async delete(id: number) {
  const existingProduct = await this.prisma.product.findUnique({
    where: { id },
  });

  if (!existingProduct) {
    throw new ProductNotFoundException(id);
  }

  return this.prisma.product.delete({
      where: { id },
    });
  }
}