import { Controller, Get, Query } from '@nestjs/common';
import { BankingService } from './banking.service';

@Controller('banking')
export class BankingController {
  constructor(private readonly bankingService: BankingService) {}

  @Get('accounts')
  getAccounts() {
    return this.bankingService.getAccounts();
  }

  @Get('transactions')
  getTransactions(@Query('accountId') accountId?: string) {
    return this.bankingService.getTransactions(accountId);
  }
}