import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

export interface AgentChatRequest {
  message: string;
  threadId?: string;
}

export interface AgentApiResponse {
  answer: string;
  threadId?: string;
  toolsCalled?: string[];
}

export interface AgentChatResponse {
  reply: string;
  threadId?: string;
  toolsCalled: string[];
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
      }))
    );
  }
}