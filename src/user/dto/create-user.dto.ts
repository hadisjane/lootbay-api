export class CreateUserDto {
  username: string;
  email: string;
  password: string;
  role?: 'USER' | 'ADMIN';
  balance?: number;
}