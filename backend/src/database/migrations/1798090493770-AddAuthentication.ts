import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuthentication1798090493770 implements MigrationInterface {
  name = 'AddAuthentication1798090493770';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" text NOT NULL, "user_id" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "last_active_at" TIMESTAMP WITH TIME ZONE NOT NULL, "mfa" text, "metadata" jsonb, CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "sessions_expires_at_index" ON "sessions"  ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "sessions_user_id_index" ON "sessions"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sign_in_challenges" ("token_hash" text NOT NULL, "user_account_id" uuid NOT NULL, "code_hash" text NOT NULL, "attempt_count" integer NOT NULL DEFAULT '0', "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_0b592d23b431d52c753feec384c" PRIMARY KEY ("token_hash"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "sign_in_challenges_user_account_id_index" ON "sign_in_challenges"  ("user_account_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "two_factor_enabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "sign_in_challenges" ADD CONSTRAINT "FK_bfbd4b7f18044b210aa7716fe68" FOREIGN KEY ("user_account_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sign_in_challenges" DROP CONSTRAINT "FK_bfbd4b7f18044b210aa7716fe68"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "two_factor_enabled"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."sign_in_challenges_user_account_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "sign_in_challenges"`);
    await queryRunner.query(`DROP INDEX "public"."sessions_user_id_index"`);
    await queryRunner.query(`DROP INDEX "public"."sessions_expires_at_index"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
  }
}
