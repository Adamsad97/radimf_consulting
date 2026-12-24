import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAccountLinks1798091740070 implements MigrationInterface {
  name = 'AddAccountLinks1798091740070';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."account_link_purpose" AS ENUM('invitation', 'password_reset')`,
    );
    await queryRunner.query(
      `CREATE TABLE "account_links" ("token_hash" text NOT NULL, "user_account_id" uuid NOT NULL, "purpose" "public"."account_link_purpose" NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_0c2e20e8aa37ab904b00e4cd5bc" PRIMARY KEY ("token_hash"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "account_links_user_account_id_index" ON "account_links"  ("user_account_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "account_links" ADD CONSTRAINT "FK_f0a359ba0ccb6e7e1a3b652f5f3" FOREIGN KEY ("user_account_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "account_links" DROP CONSTRAINT "FK_f0a359ba0ccb6e7e1a3b652f5f3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."account_links_user_account_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "account_links"`);
    await queryRunner.query(`DROP TYPE "public"."account_link_purpose"`);
  }
}
