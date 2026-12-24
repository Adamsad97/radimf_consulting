import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCaseFiles1798145996175 implements MigrationInterface {
  name = 'AddCaseFiles1798145996175';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."case_file_sharing_mode" AS ENUM('private', 'all_agents', 'selected_agents')`,
    );
    await queryRunner.query(
      `CREATE TABLE "case_files" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "reference" character varying(20) NOT NULL, "case_file_type_id" uuid NOT NULL, "title" character varying(200) NOT NULL, "beneficiary_id" uuid NOT NULL, "agent_id" uuid NOT NULL, "sharing_mode" "public"."case_file_sharing_mode" NOT NULL DEFAULT 'private', "sharing_question" text NOT NULL DEFAULT '', "shared_at" TIMESTAMP WITH TIME ZONE, "opened_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "closed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "case_files_reference_unique" UNIQUE ("reference"), CONSTRAINT "case_files_closed_is_private" CHECK (closed_at IS NULL OR sharing_mode = 'private'), CONSTRAINT "case_files_sharing_has_question" CHECK ((sharing_mode = 'private') = (sharing_question = '')), CONSTRAINT "PK_083843297d525d3287b9477548a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "case_files_agent_id_index" ON "case_files"  ("agent_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "case_files_beneficiary_id_index" ON "case_files"  ("beneficiary_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_counters" ("year" integer NOT NULL, "last_number" integer NOT NULL, CONSTRAINT "PK_3bb7f29e7269f9eda31ca4c324b" PRIMARY KEY ("year"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_steps" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "position" integer NOT NULL, "title" character varying(200) NOT NULL, "expected_documents" jsonb NOT NULL, "completed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "case_file_steps_position_unique" UNIQUE ("case_file_id", "position"), CONSTRAINT "PK_420bdc2c849e71ec901c5132e5c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."case_file_entry_kind" AS ENUM('internal_note', 'report', 'opinion')`,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_entries" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "kind" "public"."case_file_entry_kind" NOT NULL, "title" character varying(200) NOT NULL DEFAULT '', "text" text NOT NULL, "author_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_8c48306090cf1e6686c1d860142" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "case_file_entries_case_file_id_index" ON "case_file_entries"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_follow_up_actions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "day" date NOT NULL, "action" character varying(200) NOT NULL, "is_done" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_84adb05c55e026168f3d16cb274" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "case_file_follow_up_actions_case_file_id_index" ON "case_file_follow_up_actions"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_transfers" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "author_id" uuid NOT NULL, "previous_agent_id" uuid NOT NULL, "new_agent_id" uuid NOT NULL, "note" text NOT NULL, "is_beneficiary_informed" boolean NOT NULL, "transferred_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_69f6259f01eafe51339cc35b3c7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "case_file_transfers_case_file_id_index" ON "case_file_transfers"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "requested_documents" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "step_id" uuid NOT NULL, "name" character varying(200) NOT NULL, "reminder_day" date NOT NULL, "requested_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0443a4918a3cbdc475535fec106" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "requested_documents_case_file_id_index" ON "requested_documents"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_channel" AS ENUM('online', 'upload_link', 'agency', 'provided_by_agency')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_status" AS ENUM('received', 'verified', 'refused')`,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_documents" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "case_file_id" uuid NOT NULL, "requested_document_id" uuid, "name" character varying(200) NOT NULL, "media_type" character varying(100) NOT NULL, "size_in_bytes" integer NOT NULL, "storage_key" uuid, "channel" "public"."document_channel" NOT NULL, "status" "public"."document_status" NOT NULL DEFAULT 'received', "refusal_reason" character varying(200), "received_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "case_file_documents_only_requested_are_checked" CHECK (status = 'received' OR requested_document_id IS NOT NULL), CONSTRAINT "case_file_documents_refusal_reason_matches_status" CHECK ((status = 'refused') = (refusal_reason IS NOT NULL)), CONSTRAINT "PK_386ba150a57216afef7d795f001" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "case_file_documents_one_current_per_request" ON "case_file_documents"  ("requested_document_id") WHERE status <> 'refused'`,
    );
    await queryRunner.query(
      `CREATE INDEX "case_file_documents_case_file_id_index" ON "case_file_documents"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "upload_links" ("token_hash" text NOT NULL, "case_file_id" uuid NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "sent_code_count" integer NOT NULL DEFAULT '0', "code_hash" text, "code_expires_at" TIMESTAMP WITH TIME ZONE, "code_attempt_count" integer NOT NULL DEFAULT '0', "access_token_hash" text, "access_expires_at" TIMESTAMP WITH TIME ZONE, "document_count" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_04faedad793e112190315be5167" PRIMARY KEY ("token_hash"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "upload_links_case_file_id_index" ON "upload_links"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_associated_beneficiaries" ("case_file_id" uuid NOT NULL, "beneficiary_id" uuid NOT NULL, CONSTRAINT "PK_17c3f2662602597ec4117e22567" PRIMARY KEY ("case_file_id", "beneficiary_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9baf89ed7af3db21d263819839" ON "case_file_associated_beneficiaries"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_acf6d5720061c259102a67f722" ON "case_file_associated_beneficiaries"  ("beneficiary_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "case_file_invited_agents" ("case_file_id" uuid NOT NULL, "agent_id" uuid NOT NULL, CONSTRAINT "PK_3f048de33b6447e67225269e910" PRIMARY KEY ("case_file_id", "agent_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_33728eb353e6cca2a078f9e5b9" ON "case_file_invited_agents"  ("case_file_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_88fa268b530c9c7eae78784709" ON "case_file_invited_agents"  ("agent_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" ADD CONSTRAINT "FK_89c636b2657fa0584c9ebd21afb" FOREIGN KEY ("case_file_type_id") REFERENCES "case_file_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" ADD CONSTRAINT "FK_1c8bbf792a6b09ac9bdfd9520eb" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" ADD CONSTRAINT "FK_ca2b8474c84599c46470aa7a552" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_steps" ADD CONSTRAINT "FK_c861443b4f29355f5fc578703da" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_entries" ADD CONSTRAINT "FK_b3a35cf346f24be45ea00707589" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_entries" ADD CONSTRAINT "FK_0127c16516026d48ad486d9b0d6" FOREIGN KEY ("author_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_follow_up_actions" ADD CONSTRAINT "FK_a87e9ca351996e16c75044c7ccf" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" ADD CONSTRAINT "FK_88d869a4513f6d3fc45de57028a" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" ADD CONSTRAINT "FK_9984d10b9321953a73094e8a2e2" FOREIGN KEY ("author_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" ADD CONSTRAINT "FK_207eb6d792782f8a9aceaef0663" FOREIGN KEY ("previous_agent_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" ADD CONSTRAINT "FK_33faaf4a6aeb90a88d7ca259ea0" FOREIGN KEY ("new_agent_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" ADD CONSTRAINT "FK_7d3b46a80a37f7f4d1abd7289f4" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" ADD CONSTRAINT "FK_eac555dfd703487b713f7d2226d" FOREIGN KEY ("step_id") REFERENCES "case_file_steps"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_documents" ADD CONSTRAINT "FK_6508e590d427bbe8bf1480b5435" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_documents" ADD CONSTRAINT "FK_e4173c1a16be2e1f1c7cfd1415f" FOREIGN KEY ("requested_document_id") REFERENCES "requested_documents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "upload_links" ADD CONSTRAINT "FK_ca32ef881d903ee9a09cb7c2318" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_associated_beneficiaries" ADD CONSTRAINT "FK_9baf89ed7af3db21d263819839d" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_associated_beneficiaries" ADD CONSTRAINT "FK_acf6d5720061c259102a67f7226" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_invited_agents" ADD CONSTRAINT "FK_33728eb353e6cca2a078f9e5b95" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_invited_agents" ADD CONSTRAINT "FK_88fa268b530c9c7eae78784709a" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "case_file_invited_agents" DROP CONSTRAINT "FK_88fa268b530c9c7eae78784709a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_invited_agents" DROP CONSTRAINT "FK_33728eb353e6cca2a078f9e5b95"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_associated_beneficiaries" DROP CONSTRAINT "FK_acf6d5720061c259102a67f7226"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_associated_beneficiaries" DROP CONSTRAINT "FK_9baf89ed7af3db21d263819839d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "upload_links" DROP CONSTRAINT "FK_ca32ef881d903ee9a09cb7c2318"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_documents" DROP CONSTRAINT "FK_e4173c1a16be2e1f1c7cfd1415f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_documents" DROP CONSTRAINT "FK_6508e590d427bbe8bf1480b5435"`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" DROP CONSTRAINT "FK_eac555dfd703487b713f7d2226d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "requested_documents" DROP CONSTRAINT "FK_7d3b46a80a37f7f4d1abd7289f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" DROP CONSTRAINT "FK_33faaf4a6aeb90a88d7ca259ea0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" DROP CONSTRAINT "FK_207eb6d792782f8a9aceaef0663"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" DROP CONSTRAINT "FK_9984d10b9321953a73094e8a2e2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_transfers" DROP CONSTRAINT "FK_88d869a4513f6d3fc45de57028a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_follow_up_actions" DROP CONSTRAINT "FK_a87e9ca351996e16c75044c7ccf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_entries" DROP CONSTRAINT "FK_0127c16516026d48ad486d9b0d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_entries" DROP CONSTRAINT "FK_b3a35cf346f24be45ea00707589"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_file_steps" DROP CONSTRAINT "FK_c861443b4f29355f5fc578703da"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" DROP CONSTRAINT "FK_ca2b8474c84599c46470aa7a552"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" DROP CONSTRAINT "FK_1c8bbf792a6b09ac9bdfd9520eb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_files" DROP CONSTRAINT "FK_89c636b2657fa0584c9ebd21afb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_88fa268b530c9c7eae78784709"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_33728eb353e6cca2a078f9e5b9"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_invited_agents"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_acf6d5720061c259102a67f722"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9baf89ed7af3db21d263819839"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_associated_beneficiaries"`);
    await queryRunner.query(
      `DROP INDEX "public"."upload_links_case_file_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "upload_links"`);
    await queryRunner.query(
      `DROP INDEX "public"."case_file_documents_case_file_id_index"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."case_file_documents_one_current_per_request"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_documents"`);
    await queryRunner.query(`DROP TYPE "public"."document_status"`);
    await queryRunner.query(`DROP TYPE "public"."document_channel"`);
    await queryRunner.query(
      `DROP INDEX "public"."requested_documents_case_file_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "requested_documents"`);
    await queryRunner.query(
      `DROP INDEX "public"."case_file_transfers_case_file_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_transfers"`);
    await queryRunner.query(
      `DROP INDEX "public"."case_file_follow_up_actions_case_file_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_follow_up_actions"`);
    await queryRunner.query(
      `DROP INDEX "public"."case_file_entries_case_file_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "case_file_entries"`);
    await queryRunner.query(`DROP TYPE "public"."case_file_entry_kind"`);
    await queryRunner.query(`DROP TABLE "case_file_steps"`);
    await queryRunner.query(`DROP TABLE "case_file_counters"`);
    await queryRunner.query(
      `DROP INDEX "public"."case_files_beneficiary_id_index"`,
    );
    await queryRunner.query(`DROP INDEX "public"."case_files_agent_id_index"`);
    await queryRunner.query(`DROP TABLE "case_files"`);
    await queryRunner.query(`DROP TYPE "public"."case_file_sharing_mode"`);
  }
}
