import {
  Controller,
  Get,
  Version,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@Controller('health')
@SkipThrottle()
@ApiTags('Health')
export class HealthController {
  constructor(
    private readonly configService: ConfigService,
    private readonly database: DataSource,
  ) {}

  @Version('1')
  @Get()
  @ApiOperation({ summary: 'Check API and database health' })
  async getHealth() {
    try {
      await this.database.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('Database is unavailable');
    }
    return {
      status: 'ok',
      service: 'api',
      environment: this.configService.get<string>('app.nodeEnv'),
      port: this.configService.get<number>('app.port'),
      timestamp: new Date().toISOString(),
    };
  }
}
