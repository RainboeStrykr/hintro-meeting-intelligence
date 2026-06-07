# AI Approach

## Provider

**Groq** (`llama-3.3-70b-versatile`) via the `groq-sdk` package.

Groq was chosen for fast inference, a generous free tier, and native `response_format: json_object` support for structured output.

---

## Prompt Design

The system prompt (`GROUNDING_PROMPT` in `src/services/aiService.ts`) instructs the model to act as a meeting intelligence analyst and return a JSON object with four arrays:

- `summary`
- `actionItems`
- `decisions`
- `followUpSuggestions`

Each item must include:

- `text` — the insight in plain language
- `citations` — at least one `{ timestamp }` referencing the source transcript segment

The transcript is appended as a user message in the format:

```
[00:01:00] Alice: We need to finish the report by Friday.
```

### Grounding rules enforced in the prompt

1. Only extract information **explicitly stated** in the transcript.
2. Do **not** invent attendees, action items, decisions, or outcomes.
3. Do **not** infer or assume information not present.
4. Every insight **must** cite exact transcript timestamp(s).
5. Return **only** valid JSON — no markdown wrappers.

Temperature is set to `0.1` to reduce creative hallucination.

---

## Citation Strategy

### Layer 1 — Prompt engineering

The prompt explicitly states grounding rules and shows the expected JSON schema with citation fields.

### Layer 2 — Structured output

Groq is called with `response_format: { type: 'json_object' }` to encourage valid JSON responses.

### Layer 3 — Server-side validation (`citationValidator.ts`)

After the LLM responds, the server validates:

1. **Schema validation** — each array field exists and is an array.
2. **Per-item validation** — every insight has non-empty `text` and at least one citation with a non-empty `timestamp`.
3. **Transcript cross-reference** — every cited timestamp must exist in the original transcript.

If any validation fails, the API returns `422` with code `CITATION_ERROR` and does not save the analysis.

---

## Hallucination Prevention

| Technique | Implementation |
|-----------|----------------|
| Explicit grounding instructions | System prompt with CRITICAL GROUNDING RULES |
| Low temperature | `temperature: 0.1` |
| JSON-only output | `response_format: json_object` |
| Mandatory citations | Reject insights without citations |
| Timestamp verification | Reject citations not in transcript |
| No post-hoc enrichment | Server never adds fields the LLM didn't return |

---

## Output Validation Strategy

```
LLM Response → parseAiResponse() → validateAnalysisResult() → validateCitationsAgainstTranscript() → Save to DB
```

- `parseAiResponse()` — strips markdown fences, parses JSON; returns `422` on parse failure.
- `validateAnalysisResult()` — validates structure and citation presence on every insight.
- `validateCitationsAgainstTranscript()` — ensures cited timestamps exist in the stored transcript.

Only validated, grounded analysis is persisted to `MeetingAnalysis`.

---

## Known Limitations

1. **LLM reliability** — Despite prompt and validation, the model may occasionally return citations that pass format checks but misattribute content. Cross-reference validation catches invalid timestamps but not semantic mismatches.
2. **No assignee extraction in AI response** — AI action items use a `text` field (e.g., "Bob will prepare release notes") rather than separate `task`/`assignee` fields. Manual action items support structured `task` + `assignee`.
3. **Single-pass analysis** — No retry or self-correction loop if the first response fails validation.
4. **English transcripts** — Prompt is English-only; non-English transcripts may produce lower-quality results.
5. **Rate limits** — Groq free tier has rate limits; the API returns `429` when exceeded.
