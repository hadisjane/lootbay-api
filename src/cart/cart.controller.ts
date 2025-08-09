import { Controller, Get, Post, Delete, Body, UseGuards, Patch } from "@nestjs/common";
import { CartService } from "./cart.service";
import { AuthGuard } from "@nestjs/passport";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { User, Role } from "@prisma/client";
import { AddToCartDto, RemoveFromCartDto, UpdateCartDto } from "./dto/cart.dto";
import { UserDecorator } from "../auth/decorators/user.decorator";

@Controller('cart')
export class CartController {
    constructor(private service: CartService) {}

    @Get()
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    getCart(@UserDecorator() user: User) {
        return this.service.getCart(user.id);
    }

    @Post()
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    addToCart(
        @UserDecorator() user: User,
        @Body() dto: AddToCartDto
    ) {
        return this.service.addToCart(user.id, dto.productId, dto.quantity);
    }

    @Patch()
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    updateCart(
        @UserDecorator() user: User,
        @Body() dto: UpdateCartDto
    ) {
        return this.service.updateCart(user.id, dto.productId, dto.quantity);
    } 

    @Delete()
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    removeFromCart(
        @UserDecorator() user: User,
        @Body() dto: RemoveFromCartDto
    ) {
        return this.service.removeFromCart(user.id, dto.productId);
    }

    @Delete('clear')
    @UseGuards(AuthGuard('jwt'), RolesGuard)
    @Roles(Role.USER, Role.ADMIN)
    clearCart(@UserDecorator() user: User) {
        return this.service.clearCart(user.id);
    }
}
