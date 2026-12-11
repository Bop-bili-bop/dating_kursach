import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { MatchingModule } from '../matching/matching.module';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatRepository } from './chat.repository';
import { ChatService } from './chat.service';
import { MessageEntity } from './entities/message.entity';
@Module({
  imports: [
    AuthModule,
    MatchingModule,
    TypeOrmModule.forFeature([MessageEntity]),
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatRepository, ChatGateway, JwtAuthGuard],
})
export class ChatModule {}
