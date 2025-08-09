import { HttpException, HttpStatus } from '@nestjs/common';

export class ProductNotFoundException extends HttpException {
  constructor(productId: number) {
    super(`Product with ID ${productId} not found`, HttpStatus.BAD_REQUEST);
  }
}
