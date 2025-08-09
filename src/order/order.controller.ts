import { Controller, Get, Post, UseGuards, Request, Patch, Param } from '@nestjs/common';
import { OrderService } from './order.service';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('orders')
export class OrderController {
    constructor(private service: OrderService) {}

    // GET /order - for user (get user orders)
    @Get()
    @UseGuards(AuthGuard('jwt'), RolesGuard)    
    @Roles(Role.USER, Role.ADMIN)
    getUserOrders(@Request() req) {     
        return this.service.getUserOrders(req.user.id);
    }


    // POST /order - for user (create order)
    @Post()
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    create(@Request() req) {
        return this.service.createOrder(req.user.id);
    }

    // PATCH /order/:id/cancel - for user (cancel order)
    @Patch(':id/cancel')
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    cancelOrder(@Request() req, @Param('id') orderId: string) {
        return this.service.cancelOrder(req.user.id, +orderId);
    }

}