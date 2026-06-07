import { AppError } from '../middleware/errorHandler';
import {
  validateInsightItem,
  validateAnalysisResult,
  validateCitationsAgainstTranscript,
} from './citationValidator';

describe('citationValidator', () => {
  const transcript = [
    { timestamp: '00:01:00', speaker: 'Alice', text: 'We need to finish the report.' },
    { timestamp: '00:02:30', speaker: 'Bob', text: 'Agreed, deadline is Friday.' },
  ];

  describe('validateInsightItem', () => {
    it('accepts valid insight with citations', () => {
      const item = { text: 'Report due Friday', citations: [{ timestamp: '00:02:30' }] };
      const result = validateInsightItem(item, 'summary', 0);
      expect(result).toEqual(item);
    });

    it('rejects insight without citations', () => {
      expect(() => validateInsightItem({ text: 'No citations' }, 'summary', 0)).toThrow(AppError);
      expect(() => validateInsightItem({ text: 'No citations' }, 'summary', 0)).toThrow(
        'must have at least one citation'
      );
    });

    it('rejects insight with empty citations array', () => {
      expect(() =>
        validateInsightItem({ text: 'Empty', citations: [] }, 'actionItems', 1)
      ).toThrow(AppError);
    });

    it('rejects citation missing timestamp', () => {
      expect(() =>
        validateInsightItem({ text: 'Bad cite', citations: [{}] }, 'decisions', 0)
      ).toThrow('timestamp is required');
    });
  });

  describe('validateAnalysisResult', () => {
    it('accepts fully valid analysis result', () => {
      const data = {
        summary: [{ text: 'Meeting about report', citations: [{ timestamp: '00:01:00' }] }],
        actionItems: [{ text: 'Finish report', citations: [{ timestamp: '00:01:00' }] }],
        decisions: [{ text: 'Deadline Friday', citations: [{ timestamp: '00:02:30' }] }],
        followUpSuggestions: [],
      };

      const result = validateAnalysisResult(data);
      expect(result.summary).toHaveLength(1);
      expect(result.followUpSuggestions).toHaveLength(0);
    });

    it('rejects missing array fields', () => {
      expect(() => validateAnalysisResult({ summary: 'not-array' })).toThrow(
        'must be an array'
      );
    });
  });

  describe('validateCitationsAgainstTranscript', () => {
    it('accepts citations matching transcript timestamps', () => {
      const analysis = {
        summary: [{ text: 'Report discussion', citations: [{ timestamp: '00:01:00' }] }],
        actionItems: [],
        decisions: [],
        followUpSuggestions: [],
      };

      const result = validateCitationsAgainstTranscript(analysis, transcript);
      expect(result).toEqual(analysis);
    });

    it('rejects citations with invalid timestamps', () => {
      const analysis = {
        summary: [{ text: 'Invented', citations: [{ timestamp: '99:99:99' }] }],
        actionItems: [],
        decisions: [],
        followUpSuggestions: [],
      };

      expect(() => validateCitationsAgainstTranscript(analysis, transcript)).toThrow(
        'not found in transcript'
      );
    });
  });
});
