import { Controller, Get, Post, Body, Param, Patch, Delete, UseGuards, Query, ValidationPipe } from '@nestjs/common';
import { ProductService } from './product.service';
import { FindAllProductsQueryDto } from './dto/query.dto';
import { Public } from '../auth/decorators/public.decorator';

@Controller('products')
export class ProductController {
  constructor(private service: ProductService) {}

  @Public()
  @Get()
  findAll(@Query(new ValidationPipe({ transform: true })) query: FindAllProductsQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

}