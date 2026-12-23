import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AgentApiService } from '../../core/services/agent-api.service';

interface KpiCard {
  label: string;
  value: string;
  delta: string;
  positive: boolean;
}

interface CategorySlice {
  name: string;
  percent: number;
  color: string;
}

interface RecentTx {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
}

interface MiniChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolsCalled?: string[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly router = inject(Router);
  private readonly agentApi = inject(AgentApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly userName = signal('Ravikanth');

  readonly kpis = signal<KpiCard[]>([
    { label: 'Available Balance', value: 'R 25,000.00', delta: '+4.2%', positive: true },
    { label: 'Monthly Spending', value: 'R 8,450.00', delta: '+6.2%', positive: false },
    { label: 'Active Accounts', value: '2', delta: 'Current + Savings', positive: true },
  ]);

  readonly categories = signal<CategorySlice[]>([
    { name: 'Groceries', percent: 32, color: '#0b5d3b' },
    { name: 'Transport', percent: 18, color: '#10b981' },
    { name: 'Utilities', percent: 15, color: '#0ea5e9' },
    { name: 'Subscriptions', percent: 12, color: '#f59e0b' },
    { name: 'Others', percent: 23, color: '#94a3b8' },
  ]);

  readonly recentTransactions = signal<RecentTx[]>([
    { id: '1', date: '21 Dec', description: 'Pick n Pay', category: 'Groceries', amount: -450 },
    { id: '2', date: '20 Dec', description: 'Uber', category: 'Transport', amount: -120 },
    { id: '3', date: '19 Dec', description: 'Netflix', category: 'Subscriptions', amount: -199 },
  ]);

  readonly donutGradient = computed(() => {
    let acc = 0;
    const stops = this.categories().map((slice) => {
      const start = acc;
      acc += slice.percent;
      return `${slice.color} ${start}% ${acc}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  });

  // Embedded right-side chatbot state
  readonly chatMessages = signal<MiniChatMessage[]>([
    {
      id: crypto.randomUUID(),
      role: 'assistant',
      content:
        "Hello Ravikanth! I'm NAssistance AI. Ask me to analyze your spending or review your synthetic accounts.",
    },
  ]);
  readonly isChatLoading = signal(false);
  readonly chatThreadId = signal<string | undefined>(undefined);
  readonly quickPrompts: readonly string[] = [
    'Analyze my grocery spending',
    'Set budget limit tips',
  ];
  chatDraft = '';

  sendChat(text?: string): void {
    const prompt = (text ?? this.chatDraft).trim();
    if (!prompt || this.isChatLoading()) return;

    this.chatMessages.update((list) => [
      ...list,
      { id: crypto.randomUUID(), role: 'user', content: prompt },
    ]);
    if (!text) this.chatDraft = '';
    this.isChatLoading.set(true);

    this.agentApi
      .sendMessage({ message: prompt, threadId: this.chatThreadId() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.chatThreadId.set(res.threadId);
          this.chatMessages.update((list) => [
            ...list,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: res.reply,
              toolsCalled: res.toolsCalled,
            },
          ]);
          this.isChatLoading.set(false);
        },
        error: () => {
          this.chatMessages.update((list) => [
            ...list,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: 'Unable to reach NestJS right now. Start the API or open the full AI Assistant.',
            },
          ]);
          this.isChatLoading.set(false);
        },
      });
  }

  openFullAssistant(): void {
    void this.router.navigate(['/ai-assistant']);
  }

  formatZar(amount: number): string {
    const sign = amount < 0 ? '-R ' : '+R ';
    return `${sign}${Math.abs(amount).toFixed(2)}`;
  }
}