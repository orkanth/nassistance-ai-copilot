import {
  Component,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { isPlatformBrowser } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import {
  BankingApiService,
  BankAccount,
  BankTransaction,
} from "../../core/services/banking-api.service";

@Component({
  selector: "app-transactions",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./transactions.component.html",
  styleUrl: './transactions.component.css',
})
export class TransactionsComponent implements OnInit {
  private readonly bankingApi = inject(BankingApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);

  readonly accounts = signal<BankAccount[]>([]);
  readonly transactions = signal<BankTransaction[]>([]);
  readonly dataSource = signal<"sandbox" | "mock">("mock");
  readonly selectedAccountId = signal<string>("");
  readonly searchTerm = signal<string>("");
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly filteredTransactions = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const items = this.transactions();
    if (!term) return items;

    return items.filter(
      (t) =>
        t.description.toLowerCase().includes(term) ||
        (t.category ?? "").toLowerCase().includes(term) ||
        t.transactionType.toLowerCase().includes(term),
    );
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.loadAccounts();

    this.route.queryParamMap.subscribe((params) => {
      const accountId = params.get("accountId") ?? "";
      this.selectedAccountId.set(accountId);
      this.loadTransactions(accountId || undefined);
    });
  }

  private loadAccounts(): void {
    this.bankingApi.getAccounts().subscribe({
      next: (res) => this.accounts.set(res.data),
      error: () => this.accounts.set([]),
    });
  }

  loadTransactions(accountId?: string): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.bankingApi.getTransactions(accountId).subscribe({
      next: (res) => {
        this.transactions.set(res.data);
        this.dataSource.set(res.source);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.error.set(err?.message ?? "Failed to load transactions.");
        this.isLoading.set(false);
      },
    });
  }

  onAccountChange(accountId: string): void {
    this.selectedAccountId.set(accountId);
    this.loadTransactions(accountId || undefined);
  }
}
