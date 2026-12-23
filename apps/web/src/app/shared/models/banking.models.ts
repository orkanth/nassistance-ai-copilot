export type NavRoute =
  | '/dashboard'
  | '/ai-assistant'
  | '/transactions'
  | '/accounts'
  | '/knowledge-center'
  | '/reports'
  | '/settings';

export interface NavItem {
  label: string;
  route: NavRoute;
  icon: string;
}

export interface AgentCitation {
  id?: string;
  title: string;
  section?: string;
  snippet?: string;
  sourceUrl?: string;
  score?: number;
}

export interface AgentChatRequest {
  message: string;
  threadId?: string;
}

export interface AgentChatResponse {
  reply: string;
  threadId: string;
  toolsCalled?: string[];
  citations?: AgentCitation[];
}