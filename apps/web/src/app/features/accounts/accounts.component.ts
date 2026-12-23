import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

export interface BankAccount {
  id: string;
  name: string;
  type: 'Current' | 'Savings';
  maskedNumber: string;
  balance: number;
  interestRate: string;
  status: 'Active';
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
  ]);

  readonly selectedAccountId = signal<string>('acc-current');
  readonly actionNotice = signal<string | null>(null);

  readonly selectedAccount = computed(
    () => this.accounts().find((a) => a.id === this.selectedAccountId()) ?? this.accounts()[0]
  );

  readonly totalBalance = computed(() =>
    this.accounts().reduce((sum, acc) => sum + acc.balance, 0)
  );

  readonly accountTypesSummary = computed(() =>
    this.accounts()
      .map((a) => a.type)
      .join(', ')
  );

  selectAccount(id: string): void {
    this.selectedAccountId.set(id);
    this.actionNotice.set(null);
  }

  triggerQuickAction(action: 'Transfer Funds' | 'Pay a Bill' | 'Account Statement'): void {
    const acc = this.selectedAccount();
    this.actionNotice.set(
      `${action} preview for ${acc?.name} (${acc?.maskedNumber}) — read-only sandbox demo.`
    );
  }

  askAiAboutAccounts(): void {
    const prompt = `Review my synthetic accounts (Total: R ${this.totalBalance().toFixed(2)}, ${this.accountTypesSummary()}) and suggest how to optimize balances.`;
    void this.router.navigate(['/ai-assistant'], { queryParams: { q: prompt } });
  }

  formatZar(amount: number): string {
    return `R ${amount.toLocaleString('en-ZA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}