import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: (origin, callback) =>
      callback(
        null,
        !origin ||
          origin === (process.env.WEB_ORIGIN ?? 'http://localhost:3000'),
      ),
  },
})
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(ChatGateway.name);
  constructor(private readonly auth: AuthService) {}
  handleConnection(client: Socket) {
    try {
      const raw = (client.handshake.auth as Record<string, unknown>).token;
      if (typeof raw !== 'string') throw new Error();
      const payload = this.auth.verifyAccessToken(raw);
      void client.join(`user:${payload.id}`);
    } catch {
      this.logger.warn(`Rejected unauthenticated socket ${client.id}`);
      client.disconnect(true);
    }
  }
  broadcast(message: { senderId: string; recipientId: string }) {
    this.server
      .to(`user:${message.senderId}`)
      .to(`user:${message.recipientId}`)
      .emit('message:new', message);
  }
}
