import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProfiles1721000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "profiles" ("userId" uuid PRIMARY KEY, "displayName" varchar(80) NOT NULL, "birthDate" date NOT NULL, "birthTime" time NULL, "birthCity" varchar(120) NOT NULL, "city" varchar(120) NOT NULL, "bio" text NOT NULL DEFAULT '', "gender" varchar(32) NOT NULL DEFAULT 'unspecified', "interestedIn" varchar(32) NOT NULL DEFAULT 'everyone', "relationshipGoal" varchar(64) NOT NULL DEFAULT 'long-term', "photoUrl" varchar(500) NULL, "interests" jsonb NOT NULL DEFAULT '[]'::jsonb, "maxDistance" int NOT NULL DEFAULT 50, "minCompatibility" int NOT NULL DEFAULT 60, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`,
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "profiles"');
  }
}
