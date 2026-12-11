import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateMatching1721100000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(
      `CREATE TABLE "decisions" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "sourceUserId" uuid NOT NULL, "targetUserId" uuid NOT NULL, "action" varchar(12) NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "UQ_decisions_pair" UNIQUE ("sourceUserId", "targetUserId"))`,
    );
    await q.query(
      `CREATE TABLE "matches" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid(), "userAId" uuid NOT NULL, "userBId" uuid NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "UQ_matches_pair" UNIQUE ("userAId", "userBId"))`,
    );
  }
  async down(q: QueryRunner) {
    await q.query('DROP TABLE "matches"');
    await q.query('DROP TABLE "decisions"');
  }
}
