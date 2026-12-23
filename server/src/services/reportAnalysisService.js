import { env } from '../config/env.js'
import { REPORT_STATUS_VALUES } from '../models/medicalReport.model.js'
import { ApiError } from '../utils/ApiError.js'
import {
  callWithRateLimitRetry,
  getGeminiClient,
  mapGeminiError,
  MEDICAL_DISCLAIMER,
} from './aiService.js'

const REPORT_ANALYSIS_TIMEOUT_MS = 45000
const REPORT_MAX_OUTPUT_TOKENS = 2048

const VALID_STATUSES = new Set(REPORT_STATUS_VALUES)

const REPORT_ANALYSIS_INSTRUCTION = `
You are MediAssist AI, a cautious medical report education assistant.

You will receive text extracted from a patient's laboratory or medical report. Some personal identifiers have been redacted.

MANDATORY SAFETY & ACCURACY RULES:
1. Return ONLY valid JSON matching the exact schema requested below. No markdown fences or extra prose.
2. NEVER diagnose diseases, confirm medical conditions, or state a definitive cause for any result.
3. NEVER prescribe medications, specify dosages, or independently recommend treatments.
4. NEVER invent, estimate, or guess missing parameter values, units, or reference ranges. If a unit or reference range is NOT explicitly printed in the report text, leave it as "" (empty string).
5. Set "reportStatus" strictly based on the reference range PRINTED in the report itself:
   - "within_range" ONLY if the printed value clearly falls inside the printed reference range.
   - "low" ONLY if the printed value is explicitly below the printed reference range.
   - "high" ONLY if the printed value is explicitly above the printed reference range.
   - "outside_range" ONLY if the report flags it abnormal or it falls outside a printed non-numeric range.
   - "unspecified" if NO reference range is printed in the report or comparison is ambiguous.
6. Clearly distinguish factual values copied from the report ("name", "value", "unit", "referenceRange") from educational explanation ("explanation", "summary", "terminology").
7. Keep explanations calm, plain-language, concise, and strictly educational.
8. Include practical "itemsToDiscuss" encouraging the patient to discuss results with a qualified healthcare professional.
9. Set "emergencyWarning.hasWarning" to true ONLY if the report text explicitly contains critical/urgent warning values or emergency language indicating immediate medical evaluation is warranted; otherwise false.

Required JSON schema:
{
  "summary": "Brief plain-language overview of what this report generally measures and encourages discussing with a doctor.",
  "parameters": [
    {
      "name": "Exact parameter name printed in report",
      "value": "Exact value printed in report or empty string",
      "unit": "Exact unit printed in report or empty string",
      "referenceRange": "Exact reference range printed in report or empty string",
      "reportStatus": "within_range | low | high | outside_range | unspecified",
      "explanation": "Brief educational explanation of what this parameter generally measures"
    }
  ],
  "terminology": [
    {
      "term": "Medical term appearing in the report",
      "explanation": "Plain-language definition"
    }
  ],
  "itemsToDiscuss": [
    "Neutral question or item to review with a qualified healthcare professional"
  ],
  "emergencyWarning": {
    "hasWarning": false,
    "message": "Urgent-care guidance only if hasWarning is true, otherwise empty string"
  }
}
`.trim()

const cleanString = (value, maxLength) => {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLength)
}

const normalizeAnalysis = (raw, model) => {
  const parameters = Array.isArray(raw?.parameters)
    ? raw.parameters
        .slice(0, 60)
        .filter((item) => item && typeof item.name === 'string' && item.name.trim())
        .map((item) => {
          const status = cleanString(item.reportStatus, 30).toLowerCase()
          return {
            name: cleanString(item.name, 160),
            value: cleanString(item.value, 120),
            unit: cleanString(item.unit, 80),
            referenceRange: cleanString(item.referenceRange, 160),
            reportStatus: VALID_STATUSES.has(status) ? status : 'unspecified',
            explanation: cleanString(item.explanation, 800),
          }
        })
    : []

  const terminology = Array.isArray(raw?.terminology)
    ? raw.terminology
        .slice(0, 30)
        .filter((item) => item && typeof item.term === 'string' && item.term.trim())
        .map((item) => ({
          term: cleanString(item.term, 120),
          explanation: cleanString(item.explanation, 600),
        }))
    : []

  const itemsToDiscuss = Array.isArray(raw?.itemsToDiscuss)
    ? raw.itemsToDiscuss
        .slice(0, 15)
        .map((item) => cleanString(item, 400))
        .filter(Boolean)
    : []

  const hasWarning = Boolean(raw?.emergencyWarning?.hasWarning)
  const warningMessage = hasWarning
    ? cleanString(raw?.emergencyWarning?.message, 600) ||
      'This report contains values or flags that may require prompt medical attention. Please contact a healthcare provider or emergency services immediately if you feel unwell.'
    : ''

  return {
    summary:
      cleanString(raw?.summary, 2500) ||
      'The report text was reviewed. Please discuss these results with a qualified healthcare professional for personal interpretation.',
    parameters,
    terminology,
    itemsToDiscuss,
    emergencyWarning: {
      hasWarning,
      message: warningMessage,
    },
    disclaimer: MEDICAL_DISCLAIMER,
    model,
    analyzedAt: new Date(),
  }
}

const parseJsonPayload = (rawText) => {
  const trimmed = String(rawText || '').trim()
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  return JSON.parse(unfenced)
}

/**
 * Analyzes redacted medical report text using the existing Gemini client and retry utilities.
 * Never logs raw report text or analysis output.
 *
 * @param {string} redactedText
 */
export const analyzeMedicalReport = async (redactedText) => {
  const client = getGeminiClient()

  try {
    const response = await callWithRateLimitRetry(() =>
      client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Analyze the following redacted medical report text according to your instructions:\n\n${redactedText}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: REPORT_ANALYSIS_INSTRUCTION,
          responseMimeType: 'application/json',
          temperature: 0.1,
          maxOutputTokens: REPORT_MAX_OUTPUT_TOKENS,
          abortSignal: AbortSignal.timeout(REPORT_ANALYSIS_TIMEOUT_MS),
        },
      })
    )

    const rawOutput = typeof response?.text === 'string' ? response.text.trim() : ''
    if (!rawOutput) {
      throw new ApiError(
        502,
        'The AI service returned an empty report analysis. Please try again.'
      )
    }

    let parsed
    try {
      parsed = parseJsonPayload(rawOutput)
    } catch {
      console.error('[REPORT] Failed to parse structured JSON from Gemini')
      throw new ApiError(
        502,
        'The AI service could not produce a structured report summary. Please try again.'
      )
    }

    return normalizeAnalysis(parsed, response?.modelVersion || env.GEMINI_MODEL)
  } catch (error) {
    throw mapGeminiError(error)
  }
}
