import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserAccount } from './user-account.entity.js';
import { UserAccountsService } from './user-accounts.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserAccount])],
  providers: [UserAccountsService],
  exports: [UserAccountsService],
})
export class UserAccountsModule {}
