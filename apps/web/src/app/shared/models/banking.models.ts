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
  title: string;
  sourceUrl?: string;
  snippet?: string;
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