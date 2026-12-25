import { HttpClient } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { finalize } from "rxjs";

export interface KnowledgeSource {
  id: string;
  title: string;
  category: string;
  section?: string;
  relevanceScore?: number;
  snippet?: string;
  updatedAt?: string;
  sourceUrl?: string;
  viewUrl?: string; // populated once NestJS SAS / proxy endpoint is wired
}

interface KnowledgeResult {
  query: string;
  answerText: string;
  answerBullets: string[];
  disclaimer: string;
  toolsCalled: string[];
  sources: KnowledgeSource[];
}

interface BackendCitation {
  id?: string;
  title?: string;
  sourceUrl?: string;
  url?: string;
  viewUrl?: string;
  category?: string;
  section?: string;
  snippet?: string;
  quote?: string;
  relevanceScore?: number;
  score?: number;
  updatedAt?: string;
}

interface BackendAiResponse {
  answer?: string;
  reply?: string;
  message?: string;
  toolsCalled?: string[];
  citations?: BackendCitation[];
}

@Component({
  selector: "app-knowledge-center",
  standalone: true,
  imports: [FormsModule],
  templateUrl: "./knowledge-center.component.html",
  styleUrl: "./knowledge-center.component.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnowledgeCenterComponent {
  private readonly http = inject(HttpClient);
  // Point this at the same endpoint your AI Assistant uses
  private readonly apiUrl = "/api/ai/chat";

  readonly query = signal("");
  readonly activeTab = signal<"answer" | "sources">("answer");
  readonly selectedSource = signal<KnowledgeSource | null>(null);
  readonly isSearching = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly result = signal<KnowledgeResult | null>(null);

  readonly quickQueries: readonly string[] = [
    "What documents are required for a home loan?",
    "Explain First Home Finance eligibility and subsidy bands",
    "What are the early termination rules for a home loan?",
    "What are the fees and benefits on Nedbank home loans?",
  ];
  readonly sourceCount = computed(() => this.result()?.sources.length ?? 0);

  search(overrideQuery?: string): void {
    const q = (overrideQuery ?? this.query()).trim();
    if (!q || this.isSearching()) return;

    this.query.set(q);
    this.isSearching.set(true);
    this.errorMessage.set(null);
    this.selectedSource.set(null);
    this.activeTab.set("answer");

    this.http
      .post<BackendAiResponse>(this.apiUrl, { message: q })
      .pipe(finalize(() => this.isSearching.set(false)))
      .subscribe({
        next: (res) => {
          const rawAnswer = (
            res.answer ??
            res.reply ??
            res.message ??
            ""
          ).trim();
          const { body, disclaimer } = this.splitDisclaimer(rawAnswer);
          const sources = (res.citations ?? []).map((c, idx) =>
            this.mapCitation(c, idx),
          );

          this.result.set({
            query: q,
            answerText: body,
            answerBullets: this.extractBullets(body),
            disclaimer,
            toolsCalled: res.toolsCalled ?? [],
            sources,
          });
        },
        error: () => {
          this.errorMessage.set(
            "Unable to reach the Knowledge Center service. Please try again.",
          );
        },
      });
  }

  openSource(source: KnowledgeSource): void {
    this.selectedSource.set(source);
  }

  closeSource(): void {
    this.selectedSource.set(null);
  }

  formatScore(score?: number): string {
    if (score == null || Number.isNaN(score)) return "Indexed";
    return `${Math.round(score * 100)}% match`;
  }

  private mapCitation(c: BackendCitation, index: number): KnowledgeSource {
    const rawUrl = c.sourceUrl ?? c.url ?? "";
    const cleanTitle = this.deriveTitle(c.title, rawUrl, index);

    const viewUrl =
      c.viewUrl ??
      (cleanTitle.toLowerCase().endsWith(".pdf")
        ? `/api/knowledge/documents/stream?file=${encodeURIComponent(cleanTitle)}`
        : undefined);

    return {
      id: c.id ?? `src-${index + 1}`,
      title: cleanTitle,
      category: c.category ?? "Policy Document",
      section: c.section,
      relevanceScore: c.relevanceScore ?? c.score,
      snippet: c.snippet ?? c.quote,
      updatedAt: c.updatedAt,
      sourceUrl: rawUrl || undefined,
      viewUrl,
    };
  }

  private deriveTitle(
    title: string | undefined,
    url: string,
    index: number,
  ): string {
    const trimmed = (title ?? "").trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    if (url) {
      try {
        const pathname = new URL(url).pathname;
        const filename = pathname.split("/").filter(Boolean).pop();
        if (filename) return decodeURIComponent(filename);
      } catch {
        // Fallback below
      }
    }

    return `Source ${index + 1}`;
  }

  private splitDisclaimer(text: string): { body: string; disclaimer: string } {
    const match = text.match(
      /(_?Note:\s*This response is for informational purposes.*_?)/i,
    );
    if (!match) {
      return { body: text, disclaimer: "" };
    }
    return {
      body: text.replace(match[0], "").trim(),
      disclaimer: match[0].replace(/^_+|_+$/g, "").trim(),
    };
  }

  private extractBullets(text: string): string[] {
    const lines = text.split("\n").map((l) => l.trim());
    const bullets = lines
      .filter((l) => /^[-*•]\s+/.test(l))
      .map((l) => l.replace(/^[-*•]\s+/, ""));
    return bullets.length >= 2 ? bullets : [];
  }
}
