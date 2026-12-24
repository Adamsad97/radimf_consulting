import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConversationsAndNotifications1798147304468 implements MigrationInterface {
  name = 'AddConversationsAndNotifications1798147304468';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "conversations" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "beneficiary_id" uuid NOT NULL, "case_file_id" uuid, "subject" character varying(200) NOT NULL, "last_message_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_ee34f4f7ced4ec8681f26bf04ef" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "conversations_beneficiary_id_index" ON "conversations"  ("beneficiary_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "conversation_messages" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "conversation_id" uuid NOT NULL, "author_id" uuid NOT NULL, "is_from_staff" boolean NOT NULL, "text" text NOT NULL, "sent_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "read_at" TIMESTAMP WITH TIME ZONE, "attachment_name" character varying(200), "attachment_media_type" character varying(100), "attachment_size_in_bytes" integer, "attachment_storage_key" uuid, "case_file_document_id" uuid, CONSTRAINT "conversation_messages_not_empty" CHECK (text <> '' OR attachment_name IS NOT NULL), CONSTRAINT "PK_113248f25c4c0a7c179b3f5a609" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "conversation_messages_conversation_id_sent_at_index" ON "conversation_messages"  ("conversation_id", "sent_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_kind" AS ENUM('appointment', 'case_file', 'document', 'message', 'assignment', 'information')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "recipient_id" uuid NOT NULL, "kind" "public"."notification_kind" NOT NULL, "text" text NOT NULL, "path" character varying(200) NOT NULL, "read_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "notifications_recipient_id_created_at_index" ON "notifications"  ("recipient_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "is_reminder_pending" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" ALTER COLUMN "reminder_day" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" ADD CONSTRAINT "FK_c7f48eb675d0ecb26c8910552f7" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" ADD CONSTRAINT "FK_799e68da21015dafa9492343141" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" ADD CONSTRAINT "FK_8e166abf2dd2ee28670e53e6803" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" ADD CONSTRAINT "FK_0d5d8e88721c40545d5d64873f7" FOREIGN KEY ("author_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" ADD CONSTRAINT "FK_5c9dcc1c41d255712403f63797f" FOREIGN KEY ("case_file_document_id") REFERENCES "case_file_documents"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "FK_5332a4daa46fd3f4e6625dd275d" FOREIGN KEY ("recipient_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "FK_5332a4daa46fd3f4e6625dd275d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" DROP CONSTRAINT "FK_5c9dcc1c41d255712403f63797f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" DROP CONSTRAINT "FK_0d5d8e88721c40545d5d64873f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversation_messages" DROP CONSTRAINT "FK_8e166abf2dd2ee28670e53e6803"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" DROP CONSTRAINT "FK_799e68da21015dafa9492343141"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conversations" DROP CONSTRAINT "FK_c7f48eb675d0ecb26c8910552f7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" ALTER COLUMN "reminder_day" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "is_reminder_pending"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."notifications_recipient_id_created_at_index"`,
    );
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TYPE "public"."notification_kind"`);
    await queryRunner.query(
      `DROP INDEX "public"."conversation_messages_conversation_id_sent_at_index"`,
    );
    await queryRunner.query(`DROP TABLE "conversation_messages"`);
    await queryRunner.query(
      `DROP INDEX "public"."conversations_beneficiary_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "conversations"`);
  }
}
