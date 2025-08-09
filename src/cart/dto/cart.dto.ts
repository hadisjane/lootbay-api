import { IsNumber } from "class-validator";

export class AddToCartDto {
    @IsNumber()
    productId: number;

    @IsNumber()
    quantity: number;
}

export class UpdateCartDto {  
    @IsNumber()
    productId: number;
    
    @IsNumber()
    quantity: number;
}

export class RemoveFromCartDto {
    @IsNumber()
    productId: number;
}

export class ClearCartDto {
    @IsNumber()
    userId: number;
}
    