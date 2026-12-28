import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { randomUUID } from 'crypto';

/**
 * Minimal accounts endpoint backed by an in-memory store (synthetic data only).
 * The TypeORM-based AccountsService (platform/accounts/) is not wired in
 * PoliciesModule yet; this controller keeps /accounts usable for dev until then.
 */
@Controller('accounts')
export class AccountsController {
  private readonly accounts = new Map<string, Record<string, any>>();

  @Post()
  createAccount(@Body() body: Record<string, any>) {
    const account = { id: randomUUID(), ...body };
    this.accounts.set(account.id, account);
    return account;
  }

  @Get()
  listAccounts() {
    return [...this.accounts.values()];
  }

  @Get(':id')
  getAccount(@Param('id') id: string) {
    const account = this.accounts.get(id);
    if (!account) {
      throw new NotFoundException(`Account not found: ${id}`);
    }
    return account;
  }
}
