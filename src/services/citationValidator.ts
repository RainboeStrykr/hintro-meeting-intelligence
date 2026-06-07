import { AnalysisResult, Citation, InsightItem, TranscriptSegment } from '../types';
import { AppError } from '../middleware/errorHandler';

const INSIGHT_FIELDS: (keyof AnalysisResult)[] = [
  'summary',
  'actionItems',
  'decisions',
  'followUpSuggestions',
];

export function validateInsightItem(item: unknown, fieldName: string, index: number): InsightItem {
  if (!item || typeof item !== 'object') {
    throw new AppError(
      'CITATION_ERROR',
      `${fieldName}[${index}]: must be an object with text and citations`,
      422
    );
  }

  const insight = item as Record<string, unknown>;

  if (typeof insight.text !== 'string' || insight.text.trim() === '') {
    throw new AppError(
      'CITATION_ERROR',
      `${fieldName}[${index}]: text is required`,
      422
    );
  }

  if (!Array.isArray(insight.citations) || insight.citations.length === 0) {
    throw new AppError(
      'CITATION_ERROR',
      `${fieldName}[${index}]: must have at least one citation with a timestamp`,
      422
    );
  }

  const citations: Citation[] = [];
  for (let i = 0; i < insight.citations.length; i++) {
    const citation = insight.citations[i] as Record<string, unknown>;
    if (!citation || typeof citation.timestamp !== 'string' || citation.timestamp.trim() === '') {
      throw new AppError(
        'CITATION_ERROR',
        `${fieldName}[${index}].citations[${i}]: timestamp is required`,
        422
      );
    }
    citations.push({ timestamp: citation.timestamp });
  }

  return { text: insight.text, citations };
}

export function validateAnalysisResult(data: unknown): AnalysisResult {
  if (!data || typeof data !== 'object') {
    throw new AppError('CITATION_ERROR', 'Analysis result must be an object', 422);
  }

  const result = data as Record<string, unknown>;
  const validated: AnalysisResult = {
    summary: [],
    actionItems: [],
    decisions: [],
    followUpSuggestions: [],
  };

  for (const field of INSIGHT_FIELDS) {
    if (!Array.isArray(result[field])) {
      throw new AppError('CITATION_ERROR', `${field} must be an array`, 422);
    }

    validated[field] = (result[field] as unknown[]).map((item, index) =>
      validateInsightItem(item, field, index)
    );
  }

  return validated;
}

export function validateCitationsAgainstTranscript(
  analysis: AnalysisResult,
  transcript: TranscriptSegment[]
): AnalysisResult {
  const validTimestamps = new Set(transcript.map((s) => s.timestamp));
  const flagged: string[] = [];

  for (const field of INSIGHT_FIELDS) {
    for (const item of analysis[field]) {
      for (const citation of item.citations) {
        if (!validTimestamps.has(citation.timestamp)) {
          flagged.push(
            `Citation timestamp "${citation.timestamp}" in ${field} not found in transcript`
          );
        }
      }
    }
  }

  if (flagged.length > 0) {
    throw new AppError(
      'CITATION_ERROR',
      `Invalid citations: ${flagged.join('; ')}`,
      422
    );
  }

  return analysis;
}
