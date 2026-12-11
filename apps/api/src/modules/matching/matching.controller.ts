import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CurrentUser } from '../../common/auth/authenticated-user';
import type { GatewayUser } from '../../common/auth/authenticated-user';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { MatchingService } from './matching.service';
import { DecisionDto } from './dto/decision.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';

@Controller('matching')
@ApiTags('Matching')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Missing, invalid, or expired access token',
})
@UseGuards(JwtAuthGuard)
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}
  @ApiOperation({
    summary: 'Get your planetary sky snapshot and 22-archetype matrix',
    description:
      'Date-only positions at 12:00 UTC. Ascendant and houses are not calculated; numerology is symbolic.',
  })
  @Version('1')
  @Get('sky/me')
  sky(@CurrentUser() user: GatewayUser) {
    return this.matching.sky(user.id);
  }
  @ApiOperation({ summary: 'Browse compatible profiles' })
  @Version('1')
  @Get('feed')
  feed(@CurrentUser() user: GatewayUser) {
    return this.matching.feed(user.id);
  }
  @ApiOperation({
    summary: 'Pass, like, or star a profile',
    description: 'A mutual like or star creates a match.',
  })
  @Version('1')
  @Post('decisions')
  decide(@CurrentUser() user: GatewayUser, @Body() dto: DecisionDto) {
    return this.matching.decide(user.id, dto);
  }
  @ApiOperation({ summary: 'List your mutual matches' })
  @Version('1')
  @Get('matches')
  matches(@CurrentUser() user: GatewayUser) {
    return this.matching.matches(user.id);
  }
  @ApiOperation({ summary: 'Get compatibility details' })
  @ApiParam({ name: 'otherUserId', format: 'uuid' })
  @Version('1')
  @Get('details/:otherUserId')
  detail(
    @CurrentUser() user: GatewayUser,
    @Param('otherUserId', new ParseUUIDPipe()) otherUserId: string,
  ) {
    return this.matching.detail(user.id, otherUserId);
  }
}
