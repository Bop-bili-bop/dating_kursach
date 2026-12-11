import { z } from "zod";
import { profileSchema } from "@/entities/profile/api";
import { apiClient } from "@/shared/api/client";

export const messageSchema = z.object({
  id: z.string().uuid(),
  senderId: z.string().uuid(),
  recipientId: z.string().uuid(),
  text: z.string(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
});
export const conversationSchema = z.object({
  matchId: z.string().uuid(),
  profile: profileSchema.pick({
    userId: true,
    displayName: true,
    photoUrl: true,
  }),
  compatibilityScore: z.number(),
  lastMessage: messageSchema.nullable(),
});
export type Message = z.infer<typeof messageSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export async function getConversations() {
  const { data } = await apiClient.get<unknown>("/chat/conversations");
  return z.array(conversationSchema).parse(data);
}
export async function getMessages(otherUserId: string) {
  const { data } = await apiClient.get<unknown>(
    `/chat/messages/${otherUserId}`,
  );
  return z.array(messageSchema).parse(data);
}
export async function sendMessage(recipientId: string, text: string) {
  const { data } = await apiClient.post<unknown>("/chat/messages", {
    recipientId,
    text,
  });
  return messageSchema.parse(data);
}
