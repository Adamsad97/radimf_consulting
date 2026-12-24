import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserAccounts1798090071328 implements MigrationInterface {
  name = 'CreateUserAccounts1798090071328';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."user_role" AS ENUM('beneficiary', 'agent', 'administrator')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_account_status" AS ENUM('invited', 'active', 'suspended', 'deactivated')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_accounts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "role" "public"."user_role" NOT NULL, "status" "public"."user_account_status" NOT NULL DEFAULT 'invited', "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "email" character varying(254) NOT NULL, "phone_number" character varying(10), "staff_code" character varying(9), "password_hash" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "user_accounts_staff_code_unique" UNIQUE ("staff_code"), CONSTRAINT "user_accounts_active_has_password" CHECK (status <> 'active' OR password_hash IS NOT NULL), CONSTRAINT "user_accounts_phone_number_format" CHECK (phone_number ~ '^0[1-9][0-9]{8}$'), CONSTRAINT "user_accounts_email_lowercase" CHECK (email = lower(email)), CONSTRAINT "user_accounts_staff_code_format" CHECK (staff_code ~ '^[0-9]{8}[A-Z]$'), CONSTRAINT "user_accounts_staff_code_matches_role" CHECK ((role = 'beneficiary') = (staff_code IS NULL)), CONSTRAINT "PK_125e915cf23ad1cfb43815ce59b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_accounts_beneficiary_phone_number_unique" ON "user_accounts"  ("phone_number") WHERE role = 'beneficiary'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_accounts_beneficiary_email_unique" ON "user_accounts"  ("email") WHERE role = 'beneficiary'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."user_accounts_beneficiary_email_unique"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."user_accounts_beneficiary_phone_number_unique"`,
    );
    await queryRunner.query(`DROP TABLE "user_accounts"`);
    await queryRunner.query(`DROP TYPE "public"."user_account_status"`);
    await queryRunner.query(`DROP TYPE "public"."user_role"`);
  }
}
