import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createHmac,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { QueryFailedError } from 'typeorm';

import {
  AuthResponseDto,
  AuthUserDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
} from './dto/auth.dto';
import { UserEntity } from './entities/user.entity';
import { AuthRepository } from './auth.repository';

const scrypt = promisify(scryptCallback);
const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

type JwtPayload = {
  sub: string;
  email: string;
  typ: 'access' | 'refresh';
  iat: number;
  exp: number;
  jti: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const existingUser = await this.authRepository.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await this.hashSecret(dto.password);
    let user: UserEntity;
    try {
      user = await this.authRepository.createUser(email, passwordHash);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }

    return this.issueAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const user = await this.authRepository.findByEmail(email);

    if (!user || !(await this.verifySecret(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueAuthResponse(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    const user = await this.requireValidRefreshToken(dto.refreshToken);
    const tokens = this.createTokens(user);
    const nextHash = await this.hashSecret(tokens.refreshToken);
    const rotated = await this.authRepository.replaceRefreshTokenHash(
      user.id,
      user.refreshTokenHash!,
      nextHash,
    );
    if (!rotated) throw new UnauthorizedException('Invalid refresh token');
    return { user: this.toUserDto(user), tokens };
  }

  async logout(dto: RefreshTokenDto): Promise<void> {
    const user = await this.requireValidRefreshToken(dto.refreshToken);
    const cleared = await this.authRepository.replaceRefreshTokenHash(
      user.id,
      user.refreshTokenHash!,
      null,
    );
    if (!cleared) throw new UnauthorizedException('Invalid refresh token');
  }

  async getMe(userId: string): Promise<AuthUserDto> {
    const user = await this.authRepository.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User does not exist');
    }

    return this.toUserDto(user);
  }

  verifyAccessToken(accessToken: string): { id: string; email: string } {
    const payload = this.verifyJwt(accessToken, 'access');

    return {
      id: payload.sub,
      email: payload.email,
    };
  }

  private async issueAuthResponse(user: UserEntity): Promise<AuthResponseDto> {
    const tokens = this.createTokens(user);
    const refreshTokenHash = await this.hashSecret(tokens.refreshToken);

    await this.authRepository.setRefreshTokenHash(user.id, refreshTokenHash);

    return {
      user: this.toUserDto(user),
      tokens,
    };
  }

  private async requireValidRefreshToken(token: string): Promise<UserEntity> {
    const payload = this.verifyJwt(token, 'refresh');
    const user = await this.authRepository.findById(payload.sub);
    if (
      !user?.refreshTokenHash ||
      !(await this.verifySecret(token, user.refreshTokenHash))
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return user;
  }

  private createTokens(user: UserEntity) {
    return {
      accessToken: this.signJwt(user, 'access', ACCESS_TOKEN_TTL_SECONDS),
      refreshToken: this.signJwt(user, 'refresh', REFRESH_TOKEN_TTL_SECONDS),
    };
  }

  private signJwt(
    user: UserEntity,
    tokenType: JwtPayload['typ'],
    ttlSeconds: number,
  ): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      typ: tokenType,
      iat: now,
      exp: now + ttlSeconds,
      jti: randomUUID(),
    };

    const header = { alg: 'HS256', typ: 'JWT' };
    const encodedHeader = this.base64UrlEncode(JSON.stringify(header));
    const encodedPayload = this.base64UrlEncode(JSON.stringify(payload));
    const signature = this.sign(
      `${encodedHeader}.${encodedPayload}`,
      tokenType,
    );

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  private verifyJwt(token: string, tokenType: JwtPayload['typ']): JwtPayload {
    const [encodedHeader, encodedPayload, signature, extra] = token.split('.');

    if (!encodedHeader || !encodedPayload || !signature || extra) {
      throw new UnauthorizedException('Invalid token');
    }

    const expectedSignature = this.sign(
      `${encodedHeader}.${encodedPayload}`,
      tokenType,
    );

    if (!this.safeCompare(signature, expectedSignature)) {
      throw new UnauthorizedException('Invalid token');
    }

    let payload: JwtPayload;

    try {
      payload = JSON.parse(this.base64UrlDecode(encodedPayload)) as JwtPayload;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      payload.typ !== tokenType ||
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= now
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    return payload;
  }

  private async hashSecret(secret: string): Promise<string> {
    const salt = randomBytes(16).toString('base64url');
    const derivedKey = (await scrypt(secret, salt, 32)) as Buffer;

    return `${salt}.${derivedKey.toString('base64url')}`;
  }

  private async verifySecret(secret: string, hash: string): Promise<boolean> {
    const [salt, storedHash] = hash.split('.');

    if (!salt || !storedHash) {
      return false;
    }

    const derivedKey = (await scrypt(secret, salt, 32)) as Buffer;

    return this.safeCompare(derivedKey.toString('base64url'), storedHash);
  }

  private sign(value: string, tokenType: JwtPayload['typ']): string {
    return createHmac('sha256', this.getTokenSecret(tokenType))
      .update(value)
      .digest('base64url');
  }

  private getTokenSecret(tokenType: JwtPayload['typ']): string {
    const configKey =
      tokenType === 'refresh' ? 'jwt.refreshSecret' : 'jwt.accessSecret';
    const secret = this.configService.get<string>(configKey);

    if (!secret) {
      throw new UnauthorizedException('JWT secret is not configured');
    }

    return secret;
  }

  private safeCompare(value: string, expected: string): boolean {
    const valueBuffer = Buffer.from(value);
    const expectedBuffer = Buffer.from(expected);

    return (
      valueBuffer.length === expectedBuffer.length &&
      timingSafeEqual(valueBuffer, expectedBuffer)
    );
  }

  private base64UrlEncode(value: string): string {
    return Buffer.from(value).toString('base64url');
  }

  private base64UrlDecode(value: string): string {
    return Buffer.from(value, 'base64url').toString('utf8');
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private toUserDto(user: UserEntity): AuthUserDto {
    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
