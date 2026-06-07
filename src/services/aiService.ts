import Groq from 'groq-sdk';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { TranscriptSegment } from '../types';
import {
  validateAnalysisResult,
  validateCitationsAgainstTranscript,
} from './citationValidator';

const GROUNDING_PROMPT = `You are a meeting intelligence analyst. Analyze the provided meeting transcript and extract structured insights.

CRITICAL GROUNDING RULES:
- You must ONLY extract information explicitly stated in the transcript.
- Do NOT invent attendees, action items, decisions, or outcomes.
- Do NOT infer or assume information not present in the transcript.
- Every insight MUST cite the exact transcript timestamp(s) it was derived from.
- Each citation must reference a timestamp that exists in the provided transcript.

Return a JSON object with exactly these fields (all arrays):
{
  "summary": [{ "text": "...", "citations": [{ "timestamp": "..." }] }],
  "actionItems": [{ "text": "...", "citations": [{ "timestamp": "..." }] }],
  "decisions": [{ "text": "...", "citations": [{ "timestamp": "..." }] }],
  "followUpSuggestions": [{ "text": "...", "citations": [{ "timestamp": "..." }] }]
}

Each array item MUST have:
- "text": string describing the insight
- "citations": array with at least one object containing "timestamp" matching a transcript segment

If no action items, decisions, or follow-ups are mentioned, return empty arrays for those fields.
Return ONLY valid JSON, no markdown or extra text.`;

function formatTranscript(transcript: TranscriptSegment[]): string {
  return transcript.map((s) => `[${s.timestamp}] ${s.speaker}: ${s.text}`).join('\n');
}

function parseAiResponse(text: string): unknown {
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError('AI_PARSE_ERROR', 'Failed to parse AI response as JSON', 422);
  }
}

function handleGroqError(err: unknown): never {
  const message = err instanceof Error ? err.message : 'Groq API request failed';

  if (message.includes('429') || message.toLowerCase().includes('rate limit')) {
    throw new AppError('AI_QUOTA_EXCEEDED', 'Groq API rate limit exceeded. Try again later.', 429);
  }
  if (message.includes('401') || message.includes('403') || message.toLowerCase().includes('api key')) {
    throw new AppError('AI_AUTH_ERROR', 'Invalid Groq API key', 502);
  }
  throw new AppError('AI_ERROR', `Groq API error: ${message.slice(0, 200)}`, 502);
}

export async function analyzeMeeting(meetingId: string, userId: string) {
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId },
  });

  if (!meeting) {
    throw new AppError('NOT_FOUND', 'Meeting not found', 404);
  }

  const transcript = meeting.transcript as unknown as TranscriptSegment[];
  if (!transcript || transcript.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'Meeting has no transcript to analyze', 400);
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new AppError('INTERNAL_ERROR', 'Groq API key not configured', 500);
  }

  const groq = new Groq({ apiKey });
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const transcriptText = formatTranscript(transcript);

  let responseText: string;
  try {
    const completion = await groq.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: GROUNDING_PROMPT },
        {
          role: 'user',
          content: `--- TRANSCRIPT ---\n${transcriptText}\n--- END TRANSCRIPT ---`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    responseText = completion.choices[0]?.message?.content ?? '';
    if (!responseText) {
      throw new AppError('AI_ERROR', 'Groq returned an empty response', 502);
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    handleGroqError(err);
  }

  const rawAnalysis = parseAiResponse(responseText);
  const validated = validateAnalysisResult(rawAnalysis);
  const grounded = validateCitationsAgainstTranscript(validated, transcript);

  const saved = await prisma.meetingAnalysis.create({
    data: {
      meetingId,
      summary: grounded.summary as unknown as Prisma.InputJsonValue,
      actionItems: grounded.actionItems as unknown as Prisma.InputJsonValue,
      decisions: grounded.decisions as unknown as Prisma.InputJsonValue,
      followUpSuggestions: grounded.followUpSuggestions as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    id: saved.id,
    meetingId: saved.meetingId,
    summary: grounded.summary,
    actionItems: grounded.actionItems,
    decisions: grounded.decisions,
    followUpSuggestions: grounded.followUpSuggestions,
    createdAt: saved.createdAt,
  };
}
