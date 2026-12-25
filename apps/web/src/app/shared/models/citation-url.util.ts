export interface AssistantCitation {
  id: string;
  title: string;
  sourceUrl?: string;
  viewUrl?: string;
  section?: string;
  snippet?: string;
}

export function buildDocumentStreamUrl(filename: string, apiBase = '/api'): string {
  return `${apiBase}/knowledge/documents/stream?file=${encodeURIComponent(filename)}`;
}

export function normalizeCitation(
  raw: {
    id?: string;
    title?: string;
    sourceUrl?: string;
    url?: string;
    viewUrl?: string;
    section?: string;
    snippet?: string;
    quote?: string;
  },
  index: number,
  apiBase = '/api',
): AssistantCitation {
  const sourceUrl = raw.sourceUrl ?? raw.url;
  const title = extractCleanFilename(raw.title, sourceUrl, index);
  const isPdf = title.toLowerCase().endsWith('.pdf') || Boolean(sourceUrl?.toLowerCase().includes('.pdf'));

  return {
    id: raw.id ?? `cite-${index + 1}`,
    title,
    sourceUrl,
    viewUrl: raw.viewUrl ?? (isPdf ? buildDocumentStreamUrl(title, apiBase) : undefined),
    section: raw.section,
    snippet: raw.snippet ?? raw.quote,
  };
}

function extractCleanFilename(title: string | undefined, url: string | undefined, index: number): string {
  const trimmed = (title ?? '').trim();
  if (trimmed && !/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (url) {
    try {
      const segment = new URL(url).pathname.split('/').filter(Boolean).pop();
      if (segment) return decodeURIComponent(segment);
    } catch {
      // Fallback below
    }
  }

  return `Source ${index + 1}`;
}