import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MessageEntity } from './entities/message.entity';
@Injectable()
export class ChatRepository {
  constructor(
    @InjectRepository(MessageEntity)
    private readonly messages: Repository<MessageEntity>,
  ) {}
  save(senderId: string, recipientId: string, text: string) {
    return this.messages.save(
      this.messages.create({
        senderId,
        recipientId,
        text: text.trim(),
        readAt: null,
      }),
    );
  }
  async thread(a: string, b: string) {
    const messages = await this.messages
      .createQueryBuilder('message')
      .where(
        '(message.senderId = :a AND message.recipientId = :b) OR (message.senderId = :b AND message.recipientId = :a)',
        { a, b },
      )
      .orderBy('message.createdAt', 'DESC')
      .addOrderBy('message.id', 'DESC')
      .take(200)
      .getMany();
    return messages.reverse();
  }
  latest(a: string, b: string) {
    return this.messages
      .createQueryBuilder('message')
      .where(
        '(message.senderId = :a AND message.recipientId = :b) OR (message.senderId = :b AND message.recipientId = :a)',
        { a, b },
      )
      .orderBy('message.createdAt', 'DESC')
      .addOrderBy('message.id', 'DESC')
      .getOne();
  }
}
