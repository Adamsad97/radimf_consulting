import { randomInt, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, type Repository } from 'typeorm';
import { createSecretToken, hashSecret } from './secret-token.js';
import { SignInChallenge } from './sign-in-challenge.entity.js';

export const CODE_LIFETIME_IN_MINUTES = 10;
export const MAXIMUM_CODE_ATTEMPTS = 5;

const hashCode = (token: string, code: string): string =>
  hashSecret(`${token}:${code}`);

@Injectable()
export class SignInChallengesService {
  constructor(
    @InjectRepository(SignInChallenge)
    private readonly challengeRepository: Repository<SignInChallenge>,
  ) {}

  /** Nouveau code à 6 chiffres : le précédent code du compte n'est plus valable. */
  async createChallenge(
    userAccountId: string,
  ): Promise<{ token: string; code: string }> {
    const token = createSecretToken();
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    await this.challengeRepository.delete([
      { userAccountId },
      { expiresAt: LessThan(new Date()) },
    ]);
    await this.challengeRepository.insert({
      tokenHash: hashSecret(token),
      userAccountId,
      codeHash: hashCode(token, code),
      expiresAt: new Date(Date.now() + CODE_LIFETIME_IN_MINUTES * 60 * 1000),
    });
    return { token, code };
  }

  /** Compte d'une connexion en attente de son code, sinon null. */
  async findAccountId(token: string): Promise<string | null> {
    const challenge = await this.challengeRepository.findOneBy({
      tokenHash: hashSecret(token),
      expiresAt: MoreThan(new Date()),
    });
    return challenge?.userAccountId ?? null;
  }

  /** Identifiant du compte si le code est bon, sinon null. Un code ne sert qu'une fois. */
  async verifyCode(token: string, code: string): Promise<string | null> {
    const tokenHash = hashSecret(token);
    // L'essai est compté avant la vérification : des essais simultanés ne contournent pas la limite.
    const { affected } = await this.challengeRepository.increment(
      {
        tokenHash,
        attemptCount: LessThan(MAXIMUM_CODE_ATTEMPTS),
        expiresAt: MoreThan(new Date()),
      },
      'attemptCount',
      1,
    );
    if (!affected) return null;
    const challenge = await this.challengeRepository.findOneBy({ tokenHash });
    if (
      !challenge ||
      !timingSafeEqual(
        Buffer.from(challenge.codeHash),
        Buffer.from(hashCode(token, code)),
      )
    )
      return null;
    const deletion = await this.challengeRepository.delete({ tokenHash });
    return deletion.affected ? challenge.userAccountId : null;
  }
}
