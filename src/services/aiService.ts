import {
  AnalyzedImageAttributes,
  ItemReport,
  ParsedSearchFilters,
} from '../types';

export interface ScoredCandidateMatch {
  candidateId: string;
  score: number;
  reasoning: string;
  matching_attributes: string[];
}

export async function analyzeItemImage(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<AnalyzedImageAttributes> {
  const res = await fetch('/api/ai/analyze-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Gemini image analysis failed. Please fill in the fields manually.'
    );
  }
  return data as AnalyzedImageAttributes;
}

export async function scoreReportMatches(
  sourceReport: ItemReport,
  candidates: ItemReport[]
): Promise<ScoredCandidateMatch[]> {
  if (candidates.length === 0) return [];

  const res = await fetch('/api/ai/score-matches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceReport, candidates }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'AI matching engine could not complete scoring.'
    );
  }
  return (data.matches ?? []) as ScoredCandidateMatch[];
}

export async function parseNaturalLanguageSearch(
  query: string,
  availableLocations: string[]
): Promise<ParsedSearchFilters> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const res = await fetch('/api/ai/parse-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, availableLocations, todayIso }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Could not interpret search query with Gemini.'
    );
  }
  return data as ParsedSearchFilters;
}
