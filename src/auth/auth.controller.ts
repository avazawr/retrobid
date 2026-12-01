import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './public.decorator.js';
import { RegisterDto } from './dto/register.dto.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import { plainToInstance } from 'class-transformer';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {
constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async registerUser(@Body() body: RegisterDto): Promise<UserResponseDto> {
    const result = await this.authService.register(body);
    return plainToInstance(UserResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<{ accessToken: string }> {
    const accessToken = await this.authService.login(dto);
    return { accessToken };
  }
  
}
