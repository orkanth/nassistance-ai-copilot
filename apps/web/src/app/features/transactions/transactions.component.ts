import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

export interface TransactionItem {
  id: string;
  date: string;
  description: string;
  account: 'Current Account' | 'Savings Account';
  category: 'Groceries' | 'Transport' | 'Subscriptions' | 'Utilities' | 'Income' | 'Dining';
  amount: number;
}

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './transactions.component.html',
  styleUrl: './transactions.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsComponent {
  private readonly router = inject(Router);

  readonly allTransactions = signal<TransactionItem[]>([
    {
      id: 'tx-101',
      date: '21 Dec 2026',
      description: 'Pick n Pay',
      account: 'Current Account',
      category: 'Groceries',
      amount: -450,
    },
    {
      id: 'tx-102',
      date: '20 Dec 2026',
      description: 'Uber',
      account: 'Current Account',
      category: 'Transport',
      amount: -120,
    },
    {
      id: 'tx-103',
      date: '19 Dec 2026',
      description: 'Netflix',
      account: 'Current Account',
      category: 'Subscriptions',
      amount: -199,
    },
    {
      id: 'tx-104',
      date: '18 Dec 2026',
      description: 'Eskom',
      account: 'Current Account',
      category: 'Utilities',
      amount: -1250,
    },
    {
      id: 'tx-105',
      date: '17 Dec 2026',
      description: 'Salary Deposit',
      account: 'Current Account',
      category: 'Income',
      amount: 25000,
    },
    {
      id: 'tx-106',
      date: '15 Dec 2026',
      description: 'Interest Payout',
      account: 'Savings Account',
      category: 'Income',
      amount: 145.5,
    },
    {
      id: 'tx-107',
      date: '12 Dec 2026',
      description: 'Woolworths Food',
      account: 'Current Account',
      category: 'Groceries',
      amount: -680.25,
    },
    {
      id: 'tx-108',
      date: '10 Dec 2026',
      description: 'Nando’s Midrand',
      account: 'Current Account',
      category: 'Dining',
      amount: -245,
    },
  ]);

  readonly searchQuery = signal('');
  readonly selectedAccount = signal('All Accounts');
  readonly selectedCategory = signal('All Categories');

  readonly accounts = ['All Accounts', 'Current Account', 'Savings Account'];
  readonly categories = [
    'All Categories',
    'Groceries',
    'Transport',
    'Subscriptions',
    'Utilities',
    'Dining',
    'Income',
  ];

  readonly filteredTransactions = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const account = this.selectedAccount();
    const category = this.selectedCategory();

    return this.allTransactions().filter((tx) => {
      const matchesAccount = account === 'All Accounts' || tx.account === account;
      const matchesCategory = category === 'All Categories' || tx.category === category;
      const matchesQuery =
        !q ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.account.toLowerCase().includes(q);
      return matchesAccount && matchesCategory && matchesQuery;
    });
  });

  readonly totalOutflow = computed(() =>
    this.filteredTransactions()
      .filter((tx) => tx.amount < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0)
  );

  summarizeWithAi(): void {
    const cat = this.selectedCategory();
    const acc = this.selectedAccount();
    const prompt = `Summarize my ${cat === 'All Categories' ? '' : cat + ' '}transactions in ${acc} (synthetic demo data).`;
    void this.router.navigate(['/ai-assistant'], { queryParams: { q: prompt } });
  }

  formatZar(amount: number): string {
    const sign = amount < 0 ? '-R ' : '+R ';
    return `${sign}${Math.abs(amount).toFixed(2)}`;
  }

  categoryClass(category: TransactionItem['category']): string {
    return category.toLowerCase();
  }
}