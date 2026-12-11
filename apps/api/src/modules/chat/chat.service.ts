import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { MatchingService } from '../matching/matching.service';
import { SendMessageDto } from './dto/message.dto';
import { MessageEntity } from './entities/message.entity';
import { ChatRepository } from './chat.repository';
@Injectable()
export class ChatService {
  constructor(
    private readonly repository: ChatRepository,
    private readonly matching: MatchingService,
  ) {}
  async send(senderId: string, dto: SendMessageDto) {
    if (!dto.text.trim())
      throw new BadRequestException('Message cannot be empty');
    await this.assertMatched(senderId, dto.recipientId);
    return this.toResponse(
      await this.repository.save(senderId, dto.recipientId, dto.text),
    );
  }
  async thread(userId: string, otherUserId: string) {
    await this.assertMatched(userId, otherUserId);
    return (await this.repository.thread(userId, otherUserId)).map((message) =>
      this.toResponse(message),
    );
  }
  async conversations(userId: string) {
    const matches = await this.matching.matches(userId);
    return Promise.all(
      matches.map(async (match) => {
        const latest = await this.repository.latest(
          userId,
          match.profile.userId,
        );
        return {
          matchId: match.id,
          profile: match.profile,
          compatibilityScore: match.compatibility.overallScore,
          lastMessage: latest ? this.toResponse(latest) : null,
        };
      }),
    );
  }
  private async assertMatched(userId: string, otherUserId: string) {
    const result = await this.matching.checkMatch(userId, otherUserId);
    if (!result.matched)
      throw new ForbiddenException(
        'Chat is available only after a mutual match',
      );
  }
  private toResponse(message: MessageEntity) {
    return {
      id: message.id,
      senderId: message.senderId,
      recipientId: message.recipientId,
      text: message.text,
      createdAt: message.createdAt.toISOString(),
      readAt: message.readAt?.toISOString() ?? null,
    };
  }
}
