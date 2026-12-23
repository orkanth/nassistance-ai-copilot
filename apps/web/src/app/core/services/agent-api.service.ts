import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

export interface AgentChatRequest {
  message: string;
  threadId?: string;
}

export interface AgentCitation {
  id?: string;
  title: string;
  section?: string;
  snippet?: string;
  score?: number;
}

export interface AgentApiResponse {
  answer: string;
  threadId?: string;
  toolsCalled?: string[];
  citations?: AgentCitation[];
  piiMasked?: boolean;
  guardrailTriggered?: boolean;
}

export interface AgentChatResponse {
  reply: string;
  threadId?: string;
  toolsCalled: string[];
  citations: AgentCitation[];
  piiMasked: boolean;
  guardrailTriggered: boolean;
}

@Injectable({ providedIn: 'root' })
export class AgentApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/ai/chat';

  sendMessage(payload: AgentChatRequest): Observable<AgentChatResponse> {
    return this.http.post<AgentApiResponse>(this.endpoint, payload).pipe(
      map((res) => ({
        reply: res.answer,
        threadId: res.threadId,
        toolsCalled: res.toolsCalled ?? [],
        citations: res.citations ?? [],
        piiMasked: res.piiMasked ?? false,
        guardrailTriggered: res.guardrailTriggered ?? false,
      }))
    );
  }
}