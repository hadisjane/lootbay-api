import { Controller, Get, UseGuards, Post, Body, Patch, Param, Delete, Query, ValidationPipe } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { RolesGuard } from '../auth/guards/roles.guard';

// DTOs
import { CreateProductDto, UpdateProductDto } from '../product/dto/product.dto';
import { UpdateOrderStatusDto } from '../order/dto/order.dto';
import { FindAllProductsQueryDto } from '../product/dto/query.dto';
import { FindAllOrdersQueryDto } from '../order/dto/query.dto';
import { FindAllUsersQueryDto } from '../user/dto/query.dto';


@Controller('admin')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
    constructor(private readonly adminService: AdminService) {}

    @Get('stats')
    getStats() {
        return this.adminService.getStats();
    }

    // --- Product Routes ---
    @Post('products')
    createProduct(@Body() dto: CreateProductDto) {
        return this.adminService.productService.create(dto);
    }

    @Get('products')
    getAllProducts(@Query(new ValidationPipe({ transform: true })) query: FindAllProductsQueryDto) {
        return this.adminService.productService.findAll({ ...query, includeInactive: true });
    }
    
    @Patch('products/:id')
    updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
        return this.adminService.productService.update(+id, dto);
    }

    @Patch('products/remove/:id')
    removeProduct(@Param('id') id: string) {
        return this.adminService.productService.remove(+id);
    }

    @Delete('products/:id')
    deleteProduct(@Param('id') id: string) {
        return this.adminService.productService.delete(+id);
    }
    
    // --- Order Routes ---
    @Get('orders')
    getAllOrders(@Query(new ValidationPipe({ transform: true })) query: FindAllOrdersQueryDto) {
        return this.adminService.orderService.getAllOrders(query);
    }
    
    @Patch('orders/:id/status')
    updateOrderStatus(@Param('id') orderId: string, @Body() dto: UpdateOrderStatusDto) {
        return this.adminService.updateOrderStatus(+orderId, dto);
    }
    
    // --- User Routes ---
    @Get('users')
    getAllUsers(@Query(new ValidationPipe({ transform: true })) query: FindAllUsersQueryDto) {
        return this.adminService.userService.findAll(query);
    }
}
