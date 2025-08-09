import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { compare } from 'bcrypt';
import { logToFile } from '../utils/logger';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string | undefined, password: string | undefined) {
    if (!username || !password) {
      this.logger.warn('Username or password not provided');
      return null;
    }

    try {
      const logData: any = { username };
      logToFile('Starting user validation', { username });
      
      // Find user by username
      const user = await this.userService.findByUsername(username);
      
      if (!user) {
        logToFile('User not found', { username });
        // Don't reveal that the user doesn't exist for security reasons
        await new Promise(resolve => setTimeout(resolve, 100)); // Add small delay to prevent timing attacks
        return null;
      }
      
      // Log user details (excluding sensitive data)
      logData.userFound = {
        id: user.id,
        username: user.username,
        role: user.role,
        passwordLength: user.password?.length || 0,
        passwordStartsWith: user.password ? '*****' : 'none',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };
      
      logToFile('User details', logData.userFound);

      // Check if user has a password
      if (!user.password) {
        logToFile('User has no password set', { username });
        return null;
      }

      // Compare passwords
      logToFile('Starting password comparison');
      let isPasswordValid = false;
      try {
        isPasswordValid = await compare(password, user.password);
      } catch (error) {
        this.logger.error(`Error comparing passwords: ${error.message}`, error.stack);
        return null;
      }
      
      logData.passwordComparison = {
        isPasswordValid,
        passwordLength: password.length,
        storedHashStartsWith: '*****' // Don't log actual hash
      };
      
      logToFile('Password comparison result', logData.passwordComparison);
      
      if (!isPasswordValid) {
        logToFile('Invalid password', { username });
        await new Promise(resolve => setTimeout(resolve, 100)); // Add small delay to prevent timing attacks
        return null;
      }

      const { password: _, ...result } = user;
      this.logger.debug(`User validated successfully: ${username}`);
      return result;
    } catch (error) {
      this.logger.error(`Error validating user ${username}: ${error.message}`, error.stack);
      // Don't leak error details to the client
      return null;
    }
  }

  async login(user: any) {
    try {
      const payload = { 
        username: user.username, 
        sub: user.id, 
        role: user.role 
      };
      
      const access_token = this.jwtService.sign(payload);
      this.logger.debug(`Generated JWT token for user: ${user.username}`);
      
      return { 
        access_token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      };
    } catch (error) {
      this.logger.error(`Error during login for user ${user?.username}: ${error.message}`, error.stack);
      throw new UnauthorizedException('Could not generate access token');
    }
  }

  async register(userData: { username: string; email: string; password: string; role?: Role }) {
    try {
      this.logger.debug(`Starting registration for user: ${userData.username}`);
      
      // Check if user with the same email or username already exists
      const existingUser = await this.userService.findByUsername(userData.username);
      if (existingUser) {
        this.logger.warn(`Registration failed - Username already exists: ${userData.username}`);
        throw new Error('Username already exists');
      }
      
      // Create the new user
      const user = await this.userService.create({
        username: userData.username,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'USER'
      });
      
      this.logger.log(`User registered successfully: ${user.username} (ID: ${user.id})`);
      
      // Return user data without sensitive information
      const { password: _, ...result } = user;
      return result;
      
    } catch (error) {
      this.logger.error(`Registration error for ${userData.username}: ${error.message}`, error.stack);
      
      // Handle known error cases
      if (error.message.includes('already exists')) {
        throw new Error(error.message);
      }
      
      // For any other errors, throw a generic error
      throw new Error('Failed to register user. Please try again.');
    }
  }
}