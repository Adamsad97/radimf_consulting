import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActivityLogAndStaffManagement1798137575721 implements MigrationInterface {
  name = 'AddActivityLogAndStaffManagement1798137575721';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Recherche sans tenir compte des accents. Laissée en place au retour arrière : une autre table peut s'en servir.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS unaccent`);
    await queryRunner.query(
      `CREATE TYPE "public"."activity_type" AS ENUM('sign_in', 'account', 'assignment', 'appointment', 'case_file', 'document', 'workshop', 'email', 'settings')`,
    );
    await queryRunner.query(
      `CREATE TABLE "activity_log_entries" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "occurred_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "author_account_id" uuid, "author_name" character varying(201) NOT NULL, "author_role" "public"."user_role", "type" "public"."activity_type" NOT NULL, "action" text NOT NULL, "subject" text, CONSTRAINT "PK_ddd850382b5df143050bdcdc0d4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "activity_log_entries_author_account_id_index" ON "activity_log_entries"  ("author_account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "activity_log_entries_occurred_at_index" ON "activity_log_entries"  ("occurred_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."agent_permission" AS ENUM('manage_other_agendas', 'reassign_appointments', 'close_case_files')`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "agent_permissions" "public"."agent_permission" array NOT NULL DEFAULT '{}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "substitute_account_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "suspension_reason" character varying(200)`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "suspended_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "last_signed_in_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "user_accounts_suspension_matches_status" CHECK ((status = 'suspended') = (suspended_at IS NOT NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "user_accounts_permissions_only_for_agents" CHECK (role = 'agent' OR agent_permissions = '{}')`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "FK_3d348531e05fcdb084127f3f24b" FOREIGN KEY ("substitute_account_id") REFERENCES "user_accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "activity_log_entries" ADD CONSTRAINT "FK_fd9c57927fb4664dd28a5149927" FOREIGN KEY ("author_account_id") REFERENCES "user_accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "activity_log_entries" DROP CONSTRAINT "FK_fd9c57927fb4664dd28a5149927"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "FK_3d348531e05fcdb084127f3f24b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "user_accounts_permissions_only_for_agents"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "user_accounts_suspension_matches_status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "last_signed_in_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "suspended_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "suspension_reason"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "substitute_account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "agent_permissions"`,
    );
    await queryRunner.query(`DROP TYPE "public"."agent_permission"`);
    await queryRunner.query(
      `DROP INDEX "public"."activity_log_entries_occurred_at_index"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."activity_log_entries_author_account_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "activity_log_entries"`);
    await queryRunner.query(`DROP TYPE "public"."activity_type"`);
  }
}
