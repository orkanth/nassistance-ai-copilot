import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface KnowledgeSource {
  id: string;
  title: string;
  category: string;
  section: string;
  relevanceScore: number;
  snippet: string;
  updatedAt: string;
}

interface KnowledgeResult {
  query: string;
  answerBullets: string[];
  disclaimer: string;
  sources: KnowledgeSource[];
}

@Component({
  selector: 'app-knowledge-center',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './knowledge-center.component.html',
  styleUrl: './knowledge-center.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnowledgeCenterComponent {
  readonly query = signal('What documents are required for a home loan?');
  readonly activeTab = signal<'answer' | 'sources'>('answer');
  readonly selectedSource = signal<KnowledgeSource | null>(null);
  readonly isSearching = signal(false);

  readonly quickQueries: readonly string[] = [
    'What documents are required for a home loan?',
    'How does a savings account interest rate work?',
    'What are the POPIA rules for banking data?',
    'How do I dispute an unauthorized card transaction?',
  ];

  private readonly mockResults: Record<string, KnowledgeResult> = {
    'home loan': {
      query: 'What documents are required for a home loan?',
      answerBullets: [
        'A valid South African ID book/card or passport.',
        'Proof of income (latest 3 payslips or audited financial statements if self-employed).',
        'Proof of residence (utility bill or lease agreement not older than 3 months).',
        'Bank statements (typically the latest 3 to 6 months).',
        'Signed home loan application form and Offer to Purchase.',
      ],
      disclaimer:
        'Requirements generally vary by applicant profile and loan type. Synthetic policy summary for demo use only.',
      sources: [
        {
          id: 'src-hl-1',
          title: 'Home Loan Guide',
          category: 'Lending Policy',
          section: 'Section 2.1 — Required Documentation',
          relevanceScore: 0.94,
          snippet:
            'Salaried applicants must submit a valid South African ID, the three most recent consecutive payslips, three months of stamped bank statements, and proof of residential address dated within 90 days.',
          updatedAt: 'Nov 2026',
        },
        {
          id: 'src-hl-2',
          title: 'Eligibility Policy',
          category: 'Credit Assessment',
          section: 'Section 4.3 — Self-Employed Applicants',
          relevanceScore: 0.89,
          snippet:
            'Self-employed applicants are typically required to provide 6 months of personal and business bank statements, latest signed annual financial statements, and a letter from a registered accountant confirming drawings.',
          updatedAt: 'Oct 2026',
        },
        {
          id: 'src-hl-3',
          title: 'Application Checklist',
          category: 'Onboarding',
          section: 'Pre-Submission Verification',
          relevanceScore: 0.84,
          snippet:
            'Before submitting to underwriting, verify that the Offer to Purchase is signed by both buyer and seller, all ID copies are legible, and income declarations match recent bank deposits.',
          updatedAt: 'Dec 2026',
        },
      ],
    },
    savings: {
      query: 'How does a savings account interest rate work?',
      answerBullets: [
        'Interest is typically calculated daily on your closing available balance.',
        'Earned interest is usually credited monthly on the statement cycle date.',
        'Effective Annual Rate (EAR) reflects compounding when interest stays in the account.',
        'Promotional or tiered rates may apply only above minimum balance thresholds.',
      ],
      disclaimer: 'Rates shown in this prototype are synthetic demo values, not live product offers.',
      sources: [
        {
          id: 'src-sv-1',
          title: 'Savings Product Sheet',
          category: 'Deposits',
          section: 'Interest Calculation Method',
          relevanceScore: 0.93,
          snippet:
            'Interest accrues daily using the formula (Balance × Nominal Rate) / 365 and capitalizes to the account on the final business day of each calendar month.',
          updatedAt: 'Dec 2026',
        },
        {
          id: 'src-sv-2',
          title: 'Account Tier Terms',
          category: 'Deposits',
          section: 'Balance Bands',
          relevanceScore: 0.82,
          snippet:
            'Accounts maintaining a balance above R 5,000 qualify for the higher interest band. Below-threshold balances revert to the base nominal rate.',
          updatedAt: 'Nov 2026',
        },
      ],
    },
  };

  readonly result = signal<KnowledgeResult>(this.mockResults['home loan']!);
  readonly sourceCount = computed(() => this.result().sources.length);

  search(overrideQuery?: string): void {
    const q = (overrideQuery ?? this.query()).trim();
    if (!q) return;

    this.query.set(q);
    this.isSearching.set(true);
    this.selectedSource.set(null);

    const lower = q.toLowerCase();
    const matched: KnowledgeResult = lower.includes('savings') || lower.includes('interest')
      ? this.mockResults['savings']!
      : this.mockResults['home loan']!;

    this.result.set({
      ...matched,
      query: q,
    });
    this.activeTab.set('answer');
    this.isSearching.set(false);
  }

  openSource(source: KnowledgeSource): void {
    this.selectedSource.set(source);
  }

  closeSource(): void {
    this.selectedSource.set(null);
  }

  formatScore(score: number): string {
    return `${Math.round(score * 100)}% match`;
  }
}