import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class CredentialsDto {
  @ApiProperty({ format: 'email', example: 'alex@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    format: 'password',
    example: 'StrongPass123!',
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class RegisterDto extends CredentialsDto {}
export class LoginDto extends CredentialsDto {}

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh token returned by register, login, or refresh',
    minLength: 1,
    maxLength: 4096,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  refreshToken!: string;
}

export class LogoutDto {
  @ApiProperty({
    description: 'Current refresh token to revoke',
    minLength: 1,
    maxLength: 4096,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  refreshToken!: string;
}

export class AuthUserDto {
  id!: string;
  email!: string;
  createdAt!: string;
}
export class AuthTokensDto {
  accessToken!: string;
  refreshToken!: string;
}
export class AuthResponseDto {
  user!: AuthUserDto;
  tokens!: AuthTokensDto;
}
