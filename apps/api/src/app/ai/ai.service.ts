import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AIProjectClient } from "@azure/ai-projects";
import { DefaultAzureCredential } from "@azure/identity";
import { PiiMaskingService } from "./services/pii-masking.service";
import { GuardrailsService } from "./services/guardrails.service";
import { AiCitation } from "./models/ai-chat.model";

interface ResponsesAnnotation {
  type?: string;
  title?: string;
  filename?: string;
  section?: string;
  quote?: string;
  url?: string;
  text?: string;
  file_id?: string;
  url_citation?: {
    title?: string;
    url?: string;
  };
}

interface ResponsesOutputItem {
  type?: string;
  name?: string;
  tool_name?: string;
  server_label?: string;
  content?: Array<{
    type?: string;
    text?: string;
    annotations?: ResponsesAnnotation[];
  }>;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly projectClient: AIProjectClient;
  private readonly agentName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly piiMasking: PiiMaskingService,
    private readonly guardrails: GuardrailsService,
  ) {
    const endpoint = this.configService.getOrThrow<string>(
      "FOUNDRY_PROJECT_ENDPOINT",
    );

    this.agentName =
      this.configService.getOrThrow<string>("FOUNDRY_AGENT_NAME");

    this.projectClient = new AIProjectClient(
      endpoint,
      new DefaultAzureCredential(),
    );
  }

  async chat(message: string, correlationId = "none") {
    // 1. Scrub PII before any logging or AI call
    const pii = this.piiMasking.mask(message);

    // 2. Log safely (never log raw message)
    this.logger.log(
      `[${correlationId}] Chat request received | piiRedactions=${pii.redactionCount} types=[${pii.detectedTypes.join(",")}]`,
    );

    // 3. Inbound guardrail check (stops prompt injection before hitting Foundry)
    const inbound = this.guardrails.checkInbound(pii.maskedText);
    if (!inbound.allowed) {
      return {
        answer: inbound.reason ?? "Request blocked by security guardrails.",
        piiMasked: pii.redactionCount > 0,
        redactedTypes: pii.detectedTypes,
        guardrailTriggered: true,
        citations: [],
        toolsCalled: [],
      };
    }

    const openai = this.projectClient.getOpenAIClient();

    try {
      // 4. Send ONLY the masked text to Azure AI Foundry
      const response = await openai.responses.create(
        {
          input: pii.maskedText,
        },
        {
          body: {
            agent_reference: {
              name: this.agentName,
              type: "agent_reference",
            },
          },
        },
      );

      const rawAnswer =
        response.output_text ?? "No text response received from the agent.";
      const cleanedAnswer = this.cleanCitationArtifacts(rawAnswer);

      // 5. Outbound guardrail (FAIS disclaimer)
      const safeAnswer = this.guardrails.applyOutbound(cleanedAnswer);
      const citations = this.extractCitations(response);
      const toolsCalled = this.extractToolsCalled(response);

      return {
        answer: safeAnswer,
        piiMasked: pii.redactionCount > 0,
        redactedTypes: pii.detectedTypes,
        guardrailTriggered: false,
        citations,
        toolsCalled,
      };
    } catch (error) {
      this.logger.error(
        `[${correlationId}] Foundry agent request failed`,
        error instanceof Error ? error.message : String(error),
      );

      throw new ServiceUnavailableException(
        "Unable to communicate with NedAssist AI.",
      );
    }
  }

  private cleanCitationArtifacts(text: string): string {
    return text
      .replace(/【[^】]*†[^】]*】/g, "")
      .replace(/\s+([.,;:!?])/g, "$1")
      .trim();
  }

  private extractCitations(response: unknown): AiCitation[] {
    const output = (response as { output?: ResponsesOutputItem[] })?.output;
    if (!Array.isArray(output)) return [];

    const citations: AiCitation[] = [];
    const seen = new Set<string>();

    for (const item of output) {
      for (const part of item.content ?? []) {
        for (const ann of part.annotations ?? []) {
          const sourceUrl =
            typeof ann.url === "string"
              ? ann.url
              : typeof ann.url_citation?.url === "string"
                ? ann.url_citation.url
                : undefined;

          const rawTitle =
            ann.title ??
            ann.url_citation?.title ??
            ann.filename ??
            this.deriveTitleFromUrl(sourceUrl) ??
            `Source ${citations.length + 1}`;

          const title = String(rawTitle);
          const section =
            typeof ann.section === "string" ? ann.section : undefined;
          const snippet =
            typeof ann.quote === "string"
              ? ann.quote
              : typeof ann.text === "string"
                ? ann.text
                : undefined;

          const dedupeKey = `${sourceUrl ?? ""}|${title}|${section ?? ""}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          citations.push({
            id: `cit-${citations.length + 1}`,
            title,
            section,
            snippet,
            sourceUrl,
          });
        }
      }
    }

    return citations;
  }

  private extractToolsCalled(response: unknown): string[] {
    const output = (response as { output?: ResponsesOutputItem[] })?.output;
    if (!Array.isArray(output)) return [];

    const tools = new Set<string>();
    for (const item of output) {
      if (item.type && item.type !== "message") {
        const label =
          item.name ?? item.tool_name ?? item.server_label ?? item.type;
        tools.add(label);
      }
    }

    return Array.from(tools);
  }

  private deriveTitleFromUrl(url?: string): string | undefined {
    if (!url) return undefined;
    try {
      const pathname = new URL(url).pathname;
      const segment = pathname.split("/").filter(Boolean).pop();
      return segment ? decodeURIComponent(segment) : undefined;
    } catch {
      return undefined;
    }
  }
}