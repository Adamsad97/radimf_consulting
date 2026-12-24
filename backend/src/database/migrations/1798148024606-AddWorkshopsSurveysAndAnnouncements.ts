import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWorkshopsSurveysAndAnnouncements1798148024606 implements MigrationInterface {
  name = 'AddWorkshopsSurveysAndAnnouncements1798148024606';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."announcement_level" AS ENUM('information', 'important')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."announcement_audience" AS ENUM('everyone', 'beneficiaries', 'staff')`,
    );
    await queryRunner.query(
      `CREATE TABLE "announcements" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "text" character varying(200) NOT NULL, "level" "public"."announcement_level" NOT NULL, "audience" "public"."announcement_audience" NOT NULL, "first_day" date NOT NULL, "last_day" date NOT NULL, "link_path" character varying(200), "link_label" character varying(40), CONSTRAINT "announcements_link_complete" CHECK ((link_path IS NULL) = (link_label IS NULL)), CONSTRAINT "announcements_days_in_order" CHECK (first_day <= last_day), CONSTRAINT "PK_b3ad760876ff2e19d58e05dc8b0" PRIMARY KEY ("id"))`,
    );
    // Un seul type pour les deux tables : le générateur le créait deux fois.
    await queryRunner.query(
      `CREATE TYPE "public"."survey_subject" AS ENUM('appointment', 'workshop')`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey_invitations" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "token_hash" character(64) NOT NULL, "beneficiary_id" uuid, "subject" "public"."survey_subject" NOT NULL, "label" character varying(200) NOT NULL, "day" date NOT NULL, "agent_name" character varying(200), "sent_on" date NOT NULL, CONSTRAINT "UQ_2f30dda830fac14f0881417a948" UNIQUE ("token_hash"), CONSTRAINT "PK_8a42ab5d797ea8f45e4155ebbc2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "survey_responses" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "subject" "public"."survey_subject" NOT NULL, "label" character varying(200) NOT NULL, "agent_name" character varying(200), "answered_on" date NOT NULL, "answers" jsonb NOT NULL, CONSTRAINT "PK_349995c51959d139d8e485a58ea" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "survey_responses_answered_on_index" ON "survey_responses"  ("answered_on") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."testimonial_source" AS ENUM('survey', 'agency')`,
    );
    await queryRunner.query(
      `CREATE TABLE "testimonials" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "text" character varying(500) NOT NULL, "original_text" character varying(500) NOT NULL, "signature" character varying(40) NOT NULL, "context" character varying(200) NOT NULL, "received_on" date NOT NULL, "source" "public"."testimonial_source" NOT NULL, "is_visible" boolean NOT NULL DEFAULT false, "photo_name" character varying(200), "photo_media_type" character varying(100), "photo_storage_key" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_63b03c608bd258f115a0a4a1060" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "workshop_sessions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "title" character varying(80) NOT NULL, "description" character varying(250) NOT NULL, "day" date NOT NULL, "start_time" TIME NOT NULL, "end_time" TIME NOT NULL, "location" character varying(200) NOT NULL, "capacity" integer NOT NULL, "facilitator_id" uuid NOT NULL, "cancelled_at" TIMESTAMP WITH TIME ZONE, "last_manual_reminder" jsonb, CONSTRAINT "workshop_sessions_capacity_positive" CHECK (capacity > 0), CONSTRAINT "workshop_sessions_times_in_order" CHECK (start_time < end_time), CONSTRAINT "PK_ffa377158994e3ed040f112129d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "workshop_sessions_day_index" ON "workshop_sessions"  ("day") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workshop_attendance" AS ENUM('present', 'absent')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workshop_registrations" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "arrival_number" SERIAL NOT NULL, "session_id" uuid NOT NULL, "beneficiary_id" uuid, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "email" character varying(254) NOT NULL, "phone_number" character varying(20), "special_needs" character varying(200) NOT NULL, "is_added_by_agency" boolean NOT NULL, "attendance" "public"."workshop_attendance", "is_reminder_pending" boolean NOT NULL, "is_survey_pending" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_70cf3ddc524df0a829737935939" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "workshop_registrations_session_id_email_unique" ON "workshop_registrations"  ("session_id", "email") `,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "is_survey_pending" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."notification_kind" ADD VALUE 'workshop'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."notification_kind" ADD VALUE 'survey'`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_invitations" ADD CONSTRAINT "FK_5e40b2355c7b7fd3ff5f114742e" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workshop_sessions" ADD CONSTRAINT "FK_4956d217b520d0475541b7711de" FOREIGN KEY ("facilitator_id") REFERENCES "user_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workshop_registrations" ADD CONSTRAINT "FK_2d51b5951fba464149e6f00955c" FOREIGN KEY ("session_id") REFERENCES "workshop_sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workshop_registrations" ADD CONSTRAINT "FK_c68a61c296616662dc63d5a0aad" FOREIGN KEY ("beneficiary_id") REFERENCES "user_accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workshop_registrations" DROP CONSTRAINT "FK_c68a61c296616662dc63d5a0aad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workshop_registrations" DROP CONSTRAINT "FK_2d51b5951fba464149e6f00955c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workshop_sessions" DROP CONSTRAINT "FK_4956d217b520d0475541b7711de"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_invitations" DROP CONSTRAINT "FK_5e40b2355c7b7fd3ff5f114742e"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_kind_old" AS ENUM('appointment', 'case_file', 'document', 'message', 'assignment', 'information')`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ALTER COLUMN "kind" TYPE "public"."notification_kind_old" USING "kind"::"text"::"public"."notification_kind_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."notification_kind"`);
    await queryRunner.query(
      `ALTER TYPE "public"."notification_kind_old" RENAME TO "notification_kind"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "is_survey_pending"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."workshop_registrations_session_id_email_unique"`,
    );
    await queryRunner.query(`DROP TABLE "workshop_registrations"`);
    await queryRunner.query(`DROP TYPE "public"."workshop_attendance"`);
    await queryRunner.query(
      `DROP INDEX "public"."workshop_sessions_day_index"`,
    );
    await queryRunner.query(`DROP TABLE "workshop_sessions"`);
    await queryRunner.query(`DROP TABLE "testimonials"`);
    await queryRunner.query(`DROP TYPE "public"."testimonial_source"`);
    await queryRunner.query(
      `DROP INDEX "public"."survey_responses_answered_on_index"`,
    );
    await queryRunner.query(`DROP TABLE "survey_responses"`);
    await queryRunner.query(`DROP TABLE "survey_invitations"`);
    await queryRunner.query(`DROP TYPE "public"."survey_subject"`);
    await queryRunner.query(`DROP TABLE "announcements"`);
    await queryRunner.query(`DROP TYPE "public"."announcement_audience"`);
    await queryRunner.query(`DROP TYPE "public"."announcement_level"`);
  }
}
