import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSentEmailsAndDataRetention1798148838495 implements MigrationInterface {
  name = 'AddSentEmailsAndDataRetention1798148838495';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."email_status" AS ENUM('pending', 'sent', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."email_failure_reason" AS ENUM('unknown_address', 'full_mailbox', 'refused', 'server_unavailable')`,
    );
    await queryRunner.query(
      `CREATE TABLE "sent_emails" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "recipient_id" uuid, "recipient_name" character varying(201) NOT NULL, "recipient_address" character varying(254) NOT NULL, "type" character varying(50) NOT NULL, "subject" text NOT NULL, "text" text NOT NULL, "has_hidden_secret" boolean NOT NULL, "status" "public"."email_status" NOT NULL DEFAULT 'pending', "failure_reason" "public"."email_failure_reason", "attempt_count" integer NOT NULL DEFAULT '1', "last_attempt_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7ee1d2a6cf19f1f169b980fb3d2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "sent_emails_recipient_id_index" ON "sent_emails"  ("recipient_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "sent_emails_last_attempt_at_index" ON "sent_emails"  ("last_attempt_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "anonymized_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" ADD "archived_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "sent_emails" ADD CONSTRAINT "FK_c2be1376c7a66198016d9b5c7ca" FOREIGN KEY ("recipient_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sent_emails" DROP CONSTRAINT "FK_c2be1376c7a66198016d9b5c7ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" DROP COLUMN "archived_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "anonymized_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."sent_emails_last_attempt_at_index"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."sent_emails_recipient_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "sent_emails"`);
    await queryRunner.query(`DROP TYPE "public"."email_failure_reason"`);
    await queryRunner.query(`DROP TYPE "public"."email_status"`);
  }
}
