import { Controller, Get, UseGuards, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UserDecorator } from '../auth/decorators/user.decorator';
import { UserService } from './user.service';
import { User } from '@prisma/client';

@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('profile')
  async getProfile(@UserDecorator() user: User) {
    const profile = await this.userService.findProfileById(user.id);
    if (!profile) {
      throw new NotFoundException('User profile not found');
    }
    return profile;
  }
  
}