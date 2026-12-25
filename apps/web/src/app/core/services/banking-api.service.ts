import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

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

export interface BankingResponse<T> {
  source: 'sandbox' | 'mock';
  data: T[];
}

@Injectable({ providedIn: 'root' })
export class BankingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/banking';

  getAccounts(): Observable<BankingResponse<BankAccount>> {
    return this.http.get<BankingResponse<BankAccount>>(`${this.baseUrl}/accounts`);
  }

  getTransactions(accountId?: string): Observable<BankingResponse<BankTransaction>> {
    let params = new HttpParams();
    if (accountId) {
      params = params.set('accountId', accountId);
    }
    return this.http.get<BankingResponse<BankTransaction>>(
      `${this.baseUrl}/transactions`,
      { params },
    );
  }
}