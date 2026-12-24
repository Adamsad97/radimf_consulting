import { MigrationInterface, QueryRunner } from 'typeorm';

/** Prestations et types de dossier de départ : l'administrateur les modifie ensuite librement. */
const INITIAL_SERVICE_OFFERINGS = [
  {
    title: 'Orientation initiale',
    durationInMinutes: 15,
    priceInCents: null,
    description:
      'Premier échange pour comprendre votre besoin et vous orienter.',
    isBookableOnline: true,
  },
  {
    title: 'Accompagnement administratif',
    durationInMinutes: 60,
    priceInCents: 4000,
    description:
      "Compréhension des courriers, aide à l'organisation des pièces, démarches numériques et préparation de rendez-vous.",
    isBookableOnline: true,
  },
  {
    title: 'Atelier pratique',
    durationInMinutes: 120,
    priceInCents: 22000,
    description: "Groupe jusqu'à 12 personnes.",
    isBookableOnline: false,
  },
];
const INITIAL_CASE_FILE_TYPES = [
  {
    name: 'Titre de séjour (demande ou renouvellement)',
    steps: [
      {
        title: 'Premier rendez-vous',
        expectedDocuments: [],
      },
      {
        title: 'Constitution du dossier',
        expectedDocuments: [
          "Pièce d'identité ou passeport",
          'Justificatif de domicile de moins de 3 mois',
          'Dernier titre de séjour ou récépissé',
          "Trois photos d'identité aux normes",
          "Dernier avis d'imposition",
        ],
      },
      {
        title: 'Dépôt de la demande en préfecture',
        expectedDocuments: ['Convocation de la préfecture'],
      },
      {
        title: 'Suivi de la décision',
        expectedDocuments: ['Récépissé de la demande'],
      },
    ],
  },
  {
    name: "Demande d'asile",
    steps: [
      {
        title: 'Premier rendez-vous',
        expectedDocuments: [
          "Attestation de demande d'asile",
          "Justificatif d'hébergement",
          'Acte de naissance',
        ],
      },
      {
        title: 'Préparation du récit',
        expectedDocuments: [],
      },
      {
        title: 'Dépôt de la demande',
        expectedDocuments: ['Formulaire OFPRA signé'],
      },
      {
        title: "Préparation de l'entretien",
        expectedDocuments: ["Convocation à l'entretien"],
      },
      {
        title: 'Suivi de la décision',
        expectedDocuments: [],
      },
    ],
  },
  {
    name: 'Mineur non accompagné (MNA)',
    steps: [
      {
        title: 'Premier accueil',
        expectedDocuments: [],
      },
      {
        title: 'Évaluation de la situation',
        expectedDocuments: [
          "Document d'identité (si disponible)",
          'Ordonnance de placement',
        ],
      },
      {
        title: 'Orientation vers les services compétents',
        expectedDocuments: [],
      },
      {
        title: 'Suivi',
        expectedDocuments: [],
      },
    ],
  },
  {
    name: 'Regroupement familial',
    steps: [
      {
        title: 'Premier rendez-vous',
        expectedDocuments: [],
      },
      {
        title: 'Constitution du dossier',
        expectedDocuments: [
          "Pièce d'identité ou passeport",
          'Justificatifs de ressources des 12 derniers mois',
          'Bail ou titre de propriété',
          'Actes de naissance des membres de la famille',
        ],
      },
      {
        title: 'Dépôt de la demande',
        expectedDocuments: [],
      },
      {
        title: 'Suivi de la décision',
        expectedDocuments: [],
      },
    ],
  },
  {
    name: 'Médiation interculturelle',
    steps: [
      {
        title: 'Premier entretien',
        expectedDocuments: [],
      },
      {
        title: 'Médiation',
        expectedDocuments: [],
      },
      {
        title: 'Bilan',
        expectedDocuments: [],
      },
    ],
  },
  {
    name: 'Information et orientation administrative',
    steps: [
      {
        title: 'Premier échange',
        expectedDocuments: [],
      },
      {
        title: 'Orientation',
        expectedDocuments: [],
      },
    ],
  },
];

export class AddSettings1798140538621 implements MigrationInterface {
  name = 'AddSettings1798140538621';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "case_file_types" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(200) NOT NULL, "steps" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "archived_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_75437397f5682767afc0b094e45" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "closures" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "first_day" date NOT NULL, "last_day" date NOT NULL, "reason" character varying(200) NOT NULL, CONSTRAINT "closures_days_in_order" CHECK (first_day <= last_day), CONSTRAINT "PK_46899be9fc60da350bc4d55a2de" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "closures_last_day_index" ON "closures"  ("last_day") `,
    );
    await queryRunner.query(
      `CREATE TABLE "message_templates" ("key" character varying(50) NOT NULL, "subject" character varying(200) NOT NULL, "body" text NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_08578117c79ed6c5c7f5f96588f" PRIMARY KEY ("key"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "service_offerings" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "title" character varying(200) NOT NULL, "duration_in_minutes" integer NOT NULL, "price_in_cents" integer, "description" text NOT NULL DEFAULT '', "is_bookable_online" boolean NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "archived_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "service_offerings_price_positive" CHECK (price_in_cents > 0), CONSTRAINT "service_offerings_duration_positive" CHECK (duration_in_minutes > 0), CONSTRAINT "PK_9b854841d82dd234996e82399e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "settings" ("key" character varying(50) NOT NULL, "value" jsonb NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c8639b7626fa94ba8265628f214" PRIMARY KEY ("key"))`,
    );
    // Deux types proposés ne portent pas le même nom ; un type retiré libère le sien.
    // Règles Unicode (ICU) : « É » et « é » sont reconnus quelle que soit la langue de la base.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "case_file_types_active_name_unique" ON "case_file_types" (lower("name" COLLATE "und-x-icu")) WHERE "archived_at" IS NULL`,
    );
    // Une milliseconde d'écart entre les lignes : l'ordre d'affichage suit la date de création.
    for (const [
      position,
      { title, durationInMinutes, priceInCents, description, isBookableOnline },
    ] of INITIAL_SERVICE_OFFERINGS.entries()) {
      await queryRunner.query(
        `INSERT INTO "service_offerings" ("title", "duration_in_minutes", "price_in_cents", "description", "is_bookable_online", "created_at") VALUES ($1, $2, $3, $4, $5, now() + $6 * interval '1 millisecond')`,
        [
          title,
          durationInMinutes,
          priceInCents,
          description,
          isBookableOnline,
          position,
        ],
      );
    }
    for (const [
      position,
      { name, steps },
    ] of INITIAL_CASE_FILE_TYPES.entries()) {
      await queryRunner.query(
        `INSERT INTO "case_file_types" ("name", "steps", "created_at") VALUES ($1, $2, now() + $3 * interval '1 millisecond')`,
        [name, JSON.stringify(steps), position],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "settings"`);
    await queryRunner.query(`DROP TABLE "service_offerings"`);
    await queryRunner.query(`DROP TABLE "message_templates"`);
    await queryRunner.query(`DROP INDEX "public"."closures_last_day_index"`);
    await queryRunner.query(`DROP TABLE "closures"`);
    await queryRunner.query(`DROP TABLE "case_file_types"`);
  }
}
