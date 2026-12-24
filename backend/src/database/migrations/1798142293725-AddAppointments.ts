import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAppointments1798142293725 implements MigrationInterface {
  name = 'AddAppointments1798142293725';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Extension fournie avec PostgreSQL : permet la règle « pas deux rendez-vous en même temps chez un agent ».
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);
    await queryRunner.query(
      `CREATE TYPE "public"."appointment_status" AS ENUM('confirmed', 'completed', 'absent', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "appointments" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "beneficiary_id" uuid NOT NULL, "agent_id" uuid NOT NULL, "replaced_agent_id" uuid, "service_offering_id" uuid NOT NULL, "day" date NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "status" "public"."appointment_status" NOT NULL DEFAULT 'confirmed', "notes" text NOT NULL DEFAULT '', "cancellation_reason" character varying(200), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "appointments_cancellation_reason_matches_status" CHECK (status = 'cancelled' OR cancellation_reason IS NULL), CONSTRAINT "appointments_times_in_order" CHECK (start_time < end_time), CONSTRAINT "appointments_no_overlap_for_an_agent" EXCLUDE USING gist (agent_id WITH =, tsrange(day + start_time, day + end_time) WITH &&) WHERE (status <> 'cancelled'), CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "appointments_beneficiary_id_index" ON "appointments"  ("beneficiary_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "appointments_day_index" ON "appointments"  ("day") `,
    );
    await queryRunner.query(
      `CREATE TABLE "absences" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "agent_id" uuid NOT NULL, "first_day" date NOT NULL, "last_day" date NOT NULL, "reason" character varying(200) NOT NULL, CONSTRAINT "absences_days_in_order" CHECK (first_day <= last_day), CONSTRAINT "PK_bd79346866fea8ac6f269252748" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "absences_agent_id_last_day_index" ON "absences"  ("agent_id", "last_day") `,
    );
    await queryRunner.query(
      `CREATE TABLE "blocked_slots" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "agent_id" uuid NOT NULL, "day" date NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "reason" character varying(200) NOT NULL, CONSTRAINT "blocked_slots_times_in_order" CHECK (start_time < end_time), CONSTRAINT "PK_695a263308f46c2fb48fec80fb3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "blocked_slots_agent_id_day_index" ON "blocked_slots"  ("agent_id", "day") `,
    );
    await queryRunner.query(
      `CREATE TABLE "work_weeks" ("agent_id" uuid NOT NULL, "days" jsonb NOT NULL, CONSTRAINT "PK_904d64f0783471c9fd6097335c3" PRIMARY KEY ("agent_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_cde52e559ad2d27a552089e946f" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_a1452ad328a8a54f8d3005dc732" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_0f021bbf43715c7df9d00af2928" FOREIGN KEY ("replaced_agent_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_0d0982a22915d836717ee092a63" FOREIGN KEY ("service_offering_id") REFERENCES "service_offerings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "absences" ADD CONSTRAINT "FK_c4f8a09c711da4b38f074dff9b3" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blocked_slots" ADD CONSTRAINT "FK_ce21f2328eafe9e884374b7c3fe" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "work_weeks" ADD CONSTRAINT "FK_904d64f0783471c9fd6097335c3" FOREIGN KEY ("agent_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "work_weeks" DROP CONSTRAINT "FK_904d64f0783471c9fd6097335c3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blocked_slots" DROP CONSTRAINT "FK_ce21f2328eafe9e884374b7c3fe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "absences" DROP CONSTRAINT "FK_c4f8a09c711da4b38f074dff9b3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_0d0982a22915d836717ee092a63"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_0f021bbf43715c7df9d00af2928"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_a1452ad328a8a54f8d3005dc732"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_cde52e559ad2d27a552089e946f"`,
    );
    await queryRunner.query(`DROP TABLE "work_weeks"`);
    await queryRunner.query(
      `DROP INDEX "public"."blocked_slots_agent_id_day_index"`,
    );
    await queryRunner.query(`DROP TABLE "blocked_slots"`);
    await queryRunner.query(
      `DROP INDEX "public"."absences_agent_id_last_day_index"`,
    );
    await queryRunner.query(`DROP TABLE "absences"`);
    await queryRunner.query(`DROP INDEX "public"."appointments_day_index"`);
    await queryRunner.query(
      `DROP INDEX "public"."appointments_beneficiary_id_index"`,
    );
    await queryRunner.query(`DROP TABLE "appointments"`);
    await queryRunner.query(`DROP TYPE "public"."appointment_status"`);
    await queryRunner.query(`DROP EXTENSION btree_gist`);
  }
}
