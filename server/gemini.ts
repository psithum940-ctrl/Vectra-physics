import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export function extractGeminiErrorMessage(err: unknown): { status: number; message: string } {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.',
    };
  }

  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Rate limit or quota reached. Please wait a moment and try again, or verify billing in Settings > Secrets.',
    };
  }
  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(raw)) {
    return {
      status: 403,
      message: 'Invalid or unauthorized API key. Please check your API key in Settings > Secrets.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(raw)) {
    return {
      status: 404,
      message: 'The requested model endpoint was not found. Please try again later.',
    };
  }
  return {
    status,
    message: raw.slice(0, 280) || 'An error occurred while contacting the physics solver.',
  };
}

export async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /\b(429|500|502|503|504)\b|UNAVAILABLE|overloaded/i.test(msg);
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}
