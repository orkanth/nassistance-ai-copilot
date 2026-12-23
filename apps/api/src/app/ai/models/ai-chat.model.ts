export interface AiCitation {
  id: string;
  title: string;
  section?: string;
  snippet?: string;
  sourceUrl?: string;
  score?: number;
}

export interface AiChatResponse {
  answer: string;
  piiMasked: boolean;
  redactedTypes: string[];
  guardrailTriggered: boolean;
  citations: AiCitation[];
  toolsCalled: string[];
}