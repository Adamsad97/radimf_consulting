import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBeneficiaries1798141693041 implements MigrationInterface {
  name = 'AddBeneficiaries1798141693041';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."user_accounts_beneficiary_phone_number_unique"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD "referent_agent_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ALTER COLUMN "email" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "user_accounts_referent_agent_id_index" ON "user_accounts"  ("referent_agent_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "user_accounts_phone_number_index" ON "user_accounts"  ("phone_number") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "user_accounts_referent_agent_only_for_beneficiaries" CHECK (role = 'beneficiary' OR referent_agent_id IS NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "user_accounts_email_required_to_sign_in" CHECK (email IS NOT NULL OR (role = 'beneficiary' AND password_hash IS NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ADD CONSTRAINT "FK_9a456dae225bc3375de6cd38bd8" FOREIGN KEY ("referent_agent_id") REFERENCES "user_accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "FK_9a456dae225bc3375de6cd38bd8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "user_accounts_email_required_to_sign_in"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP CONSTRAINT "user_accounts_referent_agent_only_for_beneficiaries"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."user_accounts_phone_number_index"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."user_accounts_referent_agent_id_index"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" ALTER COLUMN "email" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_accounts" DROP COLUMN "referent_agent_id"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_accounts_beneficiary_phone_number_unique" ON "user_accounts" USING btree ("phone_number") WHERE (role = 'beneficiary'::user_role)`,
    );
  }
}
