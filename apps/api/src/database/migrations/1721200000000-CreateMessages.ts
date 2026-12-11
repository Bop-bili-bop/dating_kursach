import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateMessages1721200000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(
      `CREATE TABLE "messages" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "senderId" uuid NOT NULL, "recipientId" uuid NOT NULL, "text" text NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now(), "readAt" timestamptz NULL)`,
    );
    await q.query(
      'CREATE INDEX "IDX_messages_thread" ON "messages" ("senderId", "recipientId", "createdAt")',
    );
  }
  async down(q: QueryRunner) {
    await q.query('DROP TABLE "messages"');
  }
}
