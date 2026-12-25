import { Injectable, Logger } from '@nestjs/common';

export interface BankAccount {
  accountId: string;
  accountNumber: string;
  accountName: string;
  referenceName: string;
  productName: string;
  currentBalance: number;
  availableBalance: number;
  currency: string;
}

export interface BankTransaction {
  accountId: string;
  type: 'DEBIT' | 'CREDIT';
  transactionType: string;
  status: string;
  description: string;
  amount: number;
  runningBalance: number;
  postingDate: string;
  category?: string;
}

@Injectable()
export class BankingService {
  private readonly logger = new Logger(BankingService.name);
  private tokenCache: { token: string; expiresAt: number } | null = null;

 private readonly mode = (process.env['BANK_MODE'] ?? 'hybrid').toLowerCase();
  private readonly baseUrl = process.env['BANK_BASE_URL'] ?? 'https://openapisandbox.investec.com';
  private readonly apiKey = process.env['BANK_API_KEY'] ?? '';
  private readonly basicAuth = process.env['BANK_BASIC_AUTH'] ?? '';
  private readonly mockAccounts: BankAccount[] = [
    {
      accountId: '172878438321553632224',
      accountNumber: '10010206147',
      accountName: 'Mr R Oruganti',
      referenceName: 'Private Bank Account',
      productName: 'Private Bank Account',
      currentBalance: 48250.75,
      availableBalance: 46750.75,
      currency: 'ZAR',
    },
    {
      accountId: '283948573920192837465',
      accountNumber: '10010209981',
      accountName: 'Mr R Oruganti',
      referenceName: 'Savings Vault',
      productName: 'PrimeSaver',
      currentBalance: 125400.0,
      availableBalance: 125400.0,
      currency: 'ZAR',
    },
  ];

  private readonly mockTransactions: BankTransaction[] = [
    {
      accountId: '172878438321553632224',
      type: 'DEBIT',
      transactionType: 'CardPurchases',
      status: 'POSTED',
      description: 'WOOLWORTHS MIDRAND',
      amount: 1245.5,
      runningBalance: 48250.75,
      postingDate: '2026-12-23',
      category: 'Groceries',
    },
    {
      accountId: '172878438321553632224',
      type: 'CREDIT',
      transactionType: 'Deposits',
      status: 'POSTED',
      description: 'SALARY DEPOSIT',
      amount: 55000.0,
      runningBalance: 49496.25,
      postingDate: '2026-12-20',
      category: 'Income',
    },
    {
      accountId: '172878438321553632224',
      type: 'DEBIT',
      transactionType: 'DebitOrders',
      status: 'POSTED',
      description: 'OPENSERVE FIBRE',
      amount: 999.0,
      runningBalance: 48496.25,
      postingDate: '2026-12-18',
      category: 'Utilities',
    },
    {
      accountId: '283948573920192837465',
      type: 'CREDIT',
      transactionType: 'Interest',
      status: 'POSTED',
      description: 'MONTHLY INTEREST',
      amount: 742.15,
      runningBalance: 125400.0,
      postingDate: '2026-12-15',
      category: 'Interest',
    },
  ];

  private async getAccessToken(): Promise<string> {
    if (this.tokenCache && Date.now() < this.tokenCache.expiresAt) {
      return this.tokenCache.token;
    }

    const res = await fetch(`${this.baseUrl}/identity/v2/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${this.basicAuth}`,
        'x-api-key': this.apiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
    });

    if (!res.ok) {
      throw new Error(`OAuth failed with ${res.status}`);
    }

    const data = (await res.json()) as { access_token: string; expires_in?: number };
    const expiresIn = data.expires_in ?? 1800;
    this.tokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + (expiresIn - 30) * 1000,
    };
    return data.access_token;
  }

  async getAccounts(): Promise<{ source: 'sandbox' | 'mock'; data: BankAccount[] }> {
    if (this.mode === 'mock') {
      return { source: 'mock', data: this.mockAccounts };
    }

    try {
      const token = await this.getAccessToken();
      const res = await fetch(`${this.baseUrl}/za/pb/v1/accounts`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });

      if (!res.ok) {
        throw new Error(`Sandbox /accounts returned ${res.status}`);
      }

      const json = (await res.json()) as { data?: { accounts?: BankAccount[] } };
      return { source: 'sandbox', data: json.data?.accounts ?? [] };
    } catch (err) {
      if (this.mode === 'sandbox') throw err;
      this.logger.warn(`Falling back to mock accounts: ${(err as Error).message}`);
      return { source: 'mock', data: this.mockAccounts };
    }
  }

  async getTransactions(
    accountId?: string,
  ): Promise<{ source: 'sandbox' | 'mock'; data: BankTransaction[] }> {
    if (this.mode === 'mock') {
      const filtered = accountId
        ? this.mockTransactions.filter((t) => t.accountId === accountId)
        : this.mockTransactions;
      return { source: 'mock', data: filtered };
    }

    try {
      if (!accountId) {
        const accounts = await this.getAccounts();
        accountId = accounts.data[0]?.accountId;
      }
      const token = await this.getAccessToken();
      const res = await fetch(
        `${this.baseUrl}/za/pb/v1/accounts/${accountId}/transactions`,
        {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        },
      );

      if (!res.ok) {
        throw new Error(`Sandbox /transactions returned ${res.status}`);
      }

      const json = (await res.json()) as { data?: { transactions?: BankTransaction[] } };
      return { source: 'sandbox', data: json.data?.transactions ?? [] };
    } catch (err) {
      if (this.mode === 'sandbox') throw err;
      this.logger.warn(`Falling back to mock transactions: ${(err as Error).message}`);
      const filtered = accountId
        ? this.mockTransactions.filter((t) => t.accountId === accountId)
        : this.mockTransactions;
      return { source: 'mock', data: filtered };
    }
  }
}