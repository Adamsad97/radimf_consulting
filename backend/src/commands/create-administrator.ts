import { randomBytes } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import {
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';

/** Premier compte administrateur : `npm run create-administrator -- Prénom Nom adresse@exemple.fr` */
const [firstName, lastName, email] = process.argv.slice(2);
if (!firstName || !lastName || !email) {
  console.error(
    'Usage : npm run create-administrator -- Prénom Nom adresse@exemple.fr',
  );
  process.exit(1);
}

const application = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const password = `${randomBytes(12).toString('base64url')}aA1!`;
  const account = await application
    .get(UserAccountsService, { strict: false })
    .createStaffAccount({
      role: UserRole.Administrator,
      status: UserAccountStatus.Active,
      firstName,
      lastName,
      email,
      passwordHash: await application
        .get(PasswordHasher, { strict: false })
        .hash(password),
    });
  console.log(
    `Compte administrateur créé.\nIdentifiant : ${account.staffCode}\nMot de passe : ${password}\nNotez-les maintenant : le mot de passe ne sera plus jamais affiché.`,
  );
} finally {
  await application.close();
}
