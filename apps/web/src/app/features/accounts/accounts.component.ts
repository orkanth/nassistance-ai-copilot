import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

export interface BankAccount {
  id: string;
  name: string;
  type: 'Current' | 'Savings' | 'Credit';
  maskedNumber: string;
  balance: number;
  interestRate: string;
  status: 'Active' | 'Frozen';
}

@Component({
  selector: 'app-accounts',
  standalone: true,
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountsComponent {
  private readonly router = inject(Router);

  readonly accounts = signal<BankAccount[]>([
    {
      id: 'acc-current',
      name: 'Current Account',
      type: 'Current',
      maskedNumber: '•••• 4587',
      balance: 18000,
      interestRate: '0.25% p.a.',
      status: 'Active',
    },
    {
      id: 'acc-savings',
      name: 'Savings Account',
      type: 'Savings',
      maskedNumber: '•••• 7731',
      balance: 7000,
      interestRate: '5.40% p.a.',
      status: 'Active',
    },
    {
      id: 'acc-credit',
      name: 'Credit Card',
      type: 'Credit',
      maskedNumber: '•••• 9024',
      balance: 4250,
      interestRate: '18.50% p.a.',
      status: 'Active',
    },
  ]);

  readonly selectedAccountId = signal<string>('acc-current');

  readonly selectedAccount = computed(
    () => this.accounts().find((a) => a.id === this.selectedAccountId()) ?? this.accounts()[0]
  );

  readonly totalBalance = computed(() =>
    this.accounts().reduce((sum, acc) => sum + acc.balance, 0)
  );

  readonly accountTypesSummary = computed(() =>
    [...new Set(this.accounts().map((a) => a.type))].join(', ')
  );

  readonly selectedSharePercent = computed(() => {
    const total = this.totalBalance();
    const acc = this.selectedAccount();
    if (!total || !acc) return 0;
    return Math.round((acc.balance / total) * 100);
  });

  selectAccount(id: string): void {
    this.selectedAccountId.set(id);
  }

  triggerQuickAction(action: 'Transfer Funds' | 'Pay a Bill' | 'Account Statement'): void {
    const acc = this.selectedAccount();
    if (!acc) return;

    if (action === 'Account Statement') {
      void this.router.navigate(['/transactions'], {
        queryParams: { account: acc.id },
      });
      return;
    }

    const prompt =
      action === 'Transfer Funds'
        ? `Prepare a transfer from my ${acc.name} (${acc.maskedNumber}).`
        : `Help me pay a bill from my ${acc.name} (${acc.maskedNumber}).`;

    void this.router.navigate(['/ai-assistant'], {
      queryParams: { q: prompt },
    });
  }

  askAiAboutAccounts(): void {
    const prompt = `Review my synthetic accounts (Total: R ${this.totalBalance().toFixed(2)}, ${this.accountTypesSummary()}) and suggest how to optimize balances.`;
    void this.router.navigate(['/ai-assistant'], { queryParams: { q: prompt } });
  }

  getAccountIcon(type: BankAccount['type']): string {
    switch (type) {
      case 'Current':
        return '🏦';
      case 'Savings':
        return '🐷';
      case 'Credit':
        return '💳';
    }
  }

  formatZar(amount: number): string {
    return `R ${amount.toLocaleString('en-ZA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}