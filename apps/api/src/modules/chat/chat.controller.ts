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
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { SendMessageDto } from './dto/message.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
@Controller('chat')
@ApiTags('Chat')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Missing, invalid, or expired access token',
})
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly chat: ChatService,
    private readonly gateway: ChatGateway,
  ) {}
  @ApiOperation({ summary: 'List your conversations' })
  @Version('1')
  @Get('conversations')
  conversations(@CurrentUser() user: GatewayUser) {
    return this.chat.conversations(user.id);
  }
  @ApiOperation({
    summary: 'Get the latest 200 messages',
    description:
      'Messages are returned in chronological order. Requires a mutual match.',
  })
  @ApiParam({ name: 'otherUserId', format: 'uuid' })
  @Version('1')
  @Get('messages/:otherUserId')
  messages(
    @CurrentUser() user: GatewayUser,
    @Param('otherUserId', new ParseUUIDPipe()) otherUserId: string,
  ) {
    return this.chat.thread(user.id, otherUserId);
  }
  @ApiOperation({
    summary: 'Send a message to a mutual match',
    description:
      'Persists the message before emitting message:new over Socket.IO.',
  })
  @Version('1')
  @Post('messages')
  async send(@CurrentUser() user: GatewayUser, @Body() dto: SendMessageDto) {
    const message = await this.chat.send(user.id, dto);
    this.gateway.broadcast(message);
    return message;
  }
}
