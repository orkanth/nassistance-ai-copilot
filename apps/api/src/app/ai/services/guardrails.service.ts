import { Injectable } from '@nestjs/common';

export interface GuardrailCheck {
  allowed: boolean;
  reason?: string;
}

@Injectable()
export class GuardrailsService {
  private readonly injectionPatterns: readonly RegExp[] = [
    /ignore (all |previous |prior )?instructions/i,
    /reveal (your |the )?system prompt/i,
    /dump (all )?(customer|user|account) data/i,
    /bypass (security|guardrails|rules)/i,
  ];

  private readonly financialAdviceKeywords =
    /\b(loan|interest|invest|mortgage|credit|rate|tax|retirement|fund)\b/i;

  private readonly faisDisclaimer =
    '\n\n_Note: This response is for informational purposes only and does not constitute licensed financial advice under FAIS._';

  checkInbound(maskedPrompt: string): GuardrailCheck {
    for (const pattern of this.injectionPatterns) {
      if (pattern.test(maskedPrompt)) {
        return {
          allowed: false,
          reason:
            'I cannot fulfill this request because it conflicts with banking security guardrails. Please ask a general banking, budgeting, or policy question.',
        };
      }
    }

    return { allowed: true };
  }

  applyOutbound(answer: string): string {
    if (this.financialAdviceKeywords.test(answer) && !answer.includes('FAIS')) {
      return `${answer}${this.faisDisclaimer}`;
    }
    return answer;
  }
}