import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AgentApiService } from '../../core/services/agent-api.service';
import { AgentCitation } from '../../shared/models/banking.models';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolsCalled?: string[];
  citations?: AgentCitation[];
  piiMasked?: boolean;
  guardrailTriggered?: boolean;
}

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ai-assistant.component.html',
  styleUrl: './ai-assistant.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiAssistantComponent implements OnInit {
  private readonly agentApi = inject(AgentApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly messages = signal<ChatMessage[]>([
    {
      id: crypto.randomUUID(),
      role: 'assistant',
      content:
        'Hi Ravikanth — ask about your synthetic account balances, recent transactions, or banking policies.',
      timestamp: this.formatTime(),
    },
  ]);

  readonly threadId = signal<string | undefined>(undefined);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly suggestedPrompts: readonly string[] = [
    'Summarize my spending over the last 30 days',
    'What documents are required for a home loan?',
    'Explain how savings vs. current accounts differ',
    'Identify any unusual subscription charges',
  ];
readonly selectedCitation = signal<AgentCitation | null>(null);
  draft = '';

  ngOnInit(): void {
    const initialQuery = this.route.snapshot.queryParamMap.get('q')?.trim();
    if (initialQuery) {
      this.sendPrompt(initialQuery);
    }
  }

  sendPrompt(text?: string): void {
    const prompt = (text ?? this.draft).trim();
    if (!prompt || this.isLoading()) return;

    this.errorMessage.set(null);
    this.messages.update((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        role: 'user',
        content: prompt,
        timestamp: this.formatTime(),
      },
    ]);

    if (!text) {
      this.draft = '';
    }

    this.isLoading.set(true);

    this.agentApi
      .sendMessage({
        message: prompt,
        threadId: this.threadId(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.threadId.set(res.threadId);
          this.messages.update((list) => [
            ...list,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: res.reply,
              timestamp: this.formatTime(),
              toolsCalled: res.toolsCalled,
              citations: res.citations,
              piiMasked: res.piiMasked,
              guardrailTriggered: res.guardrailTriggered,
            },
          ]);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'Unable to reach the Foundry agent.');
          this.isLoading.set(false);
        },
      });
  }

  clearChat(): void {
    this.threadId.set(undefined);
    this.errorMessage.set(null);
    this.selectedCitation.set(null);
    this.messages.set([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Conversation cleared. Start a new thread whenever you are ready.',
        timestamp: this.formatTime(),
      },
    ]);
  }

  private formatTime(): string {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  openCitation(citation: AgentCitation): void {
    this.selectedCitation.set(citation);
  }

  closeCitation(): void {
    this.selectedCitation.set(null);
  }
}