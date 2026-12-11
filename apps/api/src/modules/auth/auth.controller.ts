import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Version,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import {
  LoginDto,
  LogoutDto,
  RefreshTokenDto,
  RegisterDto,
} from './dto/auth.dto';

@Controller('auth')
@ApiTags('Auth')
@ApiResponse({ status: 400, description: 'Invalid request body' })
@ApiResponse({ status: 429, description: 'Too many requests; retry later' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Version('1')
  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Create an account',
    description: 'Returns user and tokens.accessToken / tokens.refreshToken.',
  })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Version('1')
  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Log in',
    description: 'Returns user and tokens.accessToken / tokens.refreshToken.',
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Version('1')
  @Post('refresh')
  @ApiOperation({
    summary: 'Rotate access and refresh tokens',
    description:
      'Use the new refreshToken for all subsequent refresh/logout requests. Previous refresh tokens become invalid.',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid, expired, or already rotated refresh token',
  })
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Version('1')
  @Post('logout')
  @ApiOperation({ summary: 'Revoke the refresh token' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() dto: LogoutDto): Promise<void> {
    await this.authService.logout(dto);
  }
}
