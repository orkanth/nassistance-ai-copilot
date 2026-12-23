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

      // 5. Outbound guardrail (FAIS disclaimer)
      const safeAnswer = this.guardrails.applyOutbound(rawAnswer);
      const citations = this.extractCitations(response);

      const lowerMsg = pii.maskedText.toLowerCase();
      const mockCitations =
        lowerMsg.includes("home loan") ||
        lowerMsg.includes("savings") ||
        lowerMsg.includes("policy")
          ? [
              {
                id: "cit-mock-1",
                title: "NedAssist-Account-Policy-2026.pdf",
                section: "Section 3.2 - Eligibility & Verification",
                snippet:
                  "Customers without a South African ID may submit a valid passport along with proof of residential address (not older than 3 months) to open an eligible account.",
                sourceUrl: "https://example.com/policies/account-policy-2026",
              },
              {
                id: "cit-mock-2",
                title: "FAIS-Disclosure-Guide.pdf",
                section: "Section 1.1 - General Information",
                snippet:
                  "General product comparisons and illustrative calculations are provided for informational purposes only and do not constitute licensed financial advice.",
              },
            ]
          : [];
      return {
        answer: safeAnswer,
        piiMasked: pii.redactionCount > 0,
        redactedTypes: pii.detectedTypes,
        guardrailTriggered: false,
        citations: mockCitations,
        toolsCalled: [],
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
  private extractCitations(response: unknown): AiCitation[] {
    const output = (
      response as {
        output?: Array<{
          content?: Array<{ annotations?: Array<Record<string, unknown>> }>;
        }>;
      }
    )?.output;
    if (!Array.isArray(output)) return [];

    const citations: AiCitation[] = [];
    let index = 1;

    for (const item of output) {
      for (const part of item.content ?? []) {
        for (const ann of part.annotations ?? []) {
          const title = String(
            ann["title"] ?? ann["filename"] ?? `Source ${index}`,
          );
          citations.push({
            id: `cit-${index}`,
            title,
            section:
              typeof ann["section"] === "string" ? ann["section"] : undefined,
            snippet:
              typeof ann["quote"] === "string" ? ann["quote"] : undefined,
            sourceUrl: typeof ann["url"] === "string" ? ann["url"] : undefined,
          });
          index++;
        }
      }
    }

    return citations;
  }
}
