import { Body, Controller, Post, Get, UnauthorizedException, Logger, BadRequestException, HttpStatus, ValidationPipe } from '@nestjs/common';
import { Role } from '@prisma/client';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiCreatedResponse, ApiBadRequestResponse, ApiConflictResponse } from '@nestjs/swagger';
import { Public } from './decorators/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private authService: AuthService) {}

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({ status: 201, description: 'User successfully logged in' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiBody({ type: LoginDto })
  async login(@Body(new ValidationPipe()) dto: LoginDto) {
    try {
      const user = await this.authService.validateUser(dto.username, dto.password);
      
      if (!user) {
        // Use a generic message to avoid user enumeration
        this.logger.warn(`Failed login attempt for username: ${dto.username}`);
        throw new UnauthorizedException('Invalid credentials');
      }
      
      this.logger.log(`User ${dto.username} logged in successfully`);
      return this.authService.login(user);
      
    } catch (error) {
      // Log the full error for debugging
      this.logger.error(`Login error for user ${dto.username}: ${error.message}`, error.stack);
      
      // Return a generic error message to the client
      if (error instanceof UnauthorizedException) {
        throw error; // Re-throw as is if it's already an UnauthorizedException
      }
      
      throw new UnauthorizedException('Authentication failed. Please try again later.');
    }
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiCreatedResponse({ description: 'User successfully registered' })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiConflictResponse({ description: 'Username or email already exists' })
  @ApiBody({ type: RegisterDto })
  async register(@Body() dto: RegisterDto) {
    try {
      this.logger.debug(`Registration attempt for username: ${dto.username}`);
      const user = await this.authService.register({
        username: dto.username,
        email: dto.email,
        password: dto.password,
        role: Role.USER // Default role for new users
      });
      
      this.logger.log(`New user registered successfully: ${dto.username}`);
      return {
        statusCode: HttpStatus.CREATED,
        message: 'User registered successfully',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      };
    } catch (error) {
      this.logger.error(`Registration error for ${dto.username}: ${error.message}`, error.stack);
      
      // Handle duplicate username/email errors
      if (error.code === 'P2002') {
        const target = error.meta?.target?.[0];
        const message = target === 'username' 
          ? 'Username already exists' 
          : target === 'email'
            ? 'Email already in use'
            : 'User with these details already exists';
            
        throw new BadRequestException(message);
      }
      
      // Re-throw validation errors from the service
      if (error instanceof BadRequestException) {
        throw error;
      }
      
      // Generic error for any other cases
      throw new BadRequestException('Registration failed. Please try again.');
    }
  }
}