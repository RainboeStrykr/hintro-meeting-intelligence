export interface TranscriptSegment {
  timestamp: string;
  speaker: string;
  text: string;
}

export interface Citation {
  timestamp: string;
}

export interface InsightItem {
  text: string;
  citations: Citation[];
}

export interface AnalysisResult {
  summary: InsightItem[];
  actionItems: InsightItem[];
  decisions: InsightItem[];
  followUpSuggestions: InsightItem[];
}

export interface JwtPayload {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
