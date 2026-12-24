import { randomInt } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import {
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../src/user-accounts/user-account.entity.js';
import { UserAccountsService } from '../src/user-accounts/user-accounts.service.js';

const PASSWORD = 'Correct-Password-1!';

export type Person = { id: string; email: string; cookie: string };

/** Personnes connectées, toutes avec le même nom de famille : il sert à les retrouver pour les effacer. */
export async function createTestPeople(app: NestExpressApplication) {
  const lastName = `Test${Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join('')}`;
  const accountRepository = app.get(DataSource).getRepository(UserAccount);
  const passwordHash = await app
    .get(PasswordHasher, { strict: false })
    .hash(PASSWORD);
  const createEmail = () =>
    `${lastName.toLowerCase()}-${randomInt(1_000_000_000)}@example.org`;

  const send = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    { cookie }: { cookie: string } = { cookie: '' },
    body?: object,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Cookie', cookie)
      .set('X-Forwarded-For', `10.6.${randomInt(256)}.${randomInt(1, 255)}`)
      .send(body);

  async function openSession(
    audience: string,
    identifier: string | null,
  ): Promise<string> {
    const response = await send('post', '/authentication/sign-in', undefined, {
      audience,
      identifier,
      password: PASSWORD,
    }).expect(200);
    return response.get('Set-Cookie')![0].split(';')[0];
  }

  async function createStaffMember(
    role: UserRole.Agent | UserRole.Administrator,
    firstName: string,
  ): Promise<Person> {
    const email = createEmail();
    const { id, staffCode } = await app
      .get(UserAccountsService, { strict: false })
      .createStaffAccount({
        role,
        status: UserAccountStatus.Active,
        firstName,
        lastName,
        email,
        passwordHash,
      });
    await accountRepository.update({ id }, { twoFactorEnabled: false });
    return { id, email, cookie: await openSession('staff', staffCode) };
  }

  async function createBeneficiary(
    referentAgentId: string | null = null,
  ): Promise<Person> {
    const email = createEmail();
    const { id } = await accountRepository.save({
      role: UserRole.Beneficiary,
      status: UserAccountStatus.Active,
      firstName: 'Aminata',
      lastName,
      email,
      phoneNumber: '0612345678',
      passwordHash,
      referentAgentId,
    });
    return { id, email, cookie: await openSession('beneficiary', email) };
  }

  return {
    lastName,
    createEmail,
    send,
    createStaffMember,
    createBeneficiary,
    findAccounts: () => accountRepository.findBy({ lastName }),
  };
}
