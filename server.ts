import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { ai, extractGeminiErrorMessage, runWithRetry } from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '16mb' }));

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_DIFFICULTIES = new Set(['Foundation', 'Standard', 'Challenge', 'Mixed']);

const PROBLEM_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string', description: 'Concise physics sub-topic title.' },
    chapterTitle: { type: 'string', description: 'Matching A-Level Physics chapter name.' },
    difficulty: {
      type: 'string',
      enum: ['Foundation', 'Standard', 'Challenge'],
    },
    format: {
      type: 'string',
      enum: ['MCQ', 'Structured'],
    },
    marks: { type: 'integer', description: 'Typical A-Level exam mark value between 1 and 8.' },
    statement: {
      type: 'string',
      description:
        'Full problem statement with realistic numerical values and SI units. Use inline LaTeX wrapped in single dollar signs ($...$) for formulas and symbols.',
    },
    equationContext: {
      type: 'string',
      description: 'Optional given constant or key equation in raw LaTeX without dollar signs.',
    },
    options: {
      type: 'array',
      items: { type: 'string' },
      description:
        'For MCQ format only: exactly 4 distinct answer choices (may use $...$ LaTeX). For Structured format: empty array.',
    },
    correctOptionIndex: {
      type: 'integer',
      description: 'For MCQ format: 0-based index of the correct option (0..3). For Structured: 0.',
    },
    hint: {
      type: 'string',
      description: 'One concise guiding hint pointing to the right principle without giving away the answer.',
    },
    solutionSteps: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Ordered step-by-step derivation and numerical substitution using $...$ for inline LaTeX math.',
    },
    finalAnswer: {
      type: 'string',
      description: 'Concise final answer with appropriate significant figures and SI units (may use $...$).',
    },
  },
  required: [
    'topic',
    'chapterTitle',
    'difficulty',
    'format',
    'marks',
    'statement',
    'hint',
    'solutionSteps',
    'finalAnswer',
  ],
};

function sanitizeChapterId(title: string): string {
  const lower = title.toLowerCase();
  if (/measure|unit|uncertaint|error|vector|dimension/.test(lower)) return 'measurements';
  if (/kinematic|dynamic|projectile|suvat|newton|momentum|collision|force/.test(lower)) return 'kinematics';
  if (/work|energy|power|circular|centripetal|angular/.test(lower)) return 'energy-circular';
  if (/grav|orbit|electric field|coulomb|escape|potential/.test(lower)) return 'fields';
  if (/wave|optic|slit|diffract|doppler|snell|polar|sound|interference/.test(lower)) return 'waves';
  if (/circuit|kirchhoff|resist|capacitor|volt|current|ohm|emf|rc/.test(lower)) return 'electricity';
  if (/therm|gas|heat|boltzmann|entropy|latent|ideal/.test(lower)) return 'thermal';
  if (/magnet|induct|faraday|lenz|quantum|photoelectric|broglie|nuclear|atom|transformer/.test(lower))
    return 'magnetism-quantum';
  return 'kinematics';
}

app.post('/api/physics/generate-problems', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 240) : '';
    const chapter = typeof req.body?.chapter === 'string' ? req.body.chapter.trim().slice(0, 120) : 'All Chapters';
    const rawDifficulty = typeof req.body?.difficulty === 'string' ? req.body.difficulty : 'Mixed';
    const difficulty = ALLOWED_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'Mixed';
    const formatPref =
      req.body?.format === 'MCQ' || req.body?.format === 'Structured' ? req.body.format : 'Mixed';
    const requestedCount = Number(req.body?.count);
    const count = Number.isFinite(requestedCount) ? Math.min(Math.max(Math.round(requestedCount), 1), 5) : 3;

    if (!query && chapter === 'All Chapters') {
      res.status(400).json({ error: 'Please enter a physics topic, concept, or equation to search for.' });
      return;
    }

    const systemInstruction = `You are a senior Cambridge/Edexcel A-Level Physics examiner and textbook author.
Generate mathematically verified, crystal-clear exam practice problems.
Double-check EVERY numerical calculation before returning your final answer and step-by-step derivation.
Use standard SI constants: g = 9.81 m s^-2, c = 3.00 x 10^8 m s^-1, h = 6.63 x 10^-34 J s, e = 1.60 x 10^-19 C, G = 6.67 x 10^-11 N m^2 kg^-2, k_B = 1.38 x 10^-23 J K^-1, R = 8.31 J mol^-1 K^-1, N_A = 6.02 x 10^23 mol^-1, epsilon_0 = 8.85 x 10^-12 F m^-1.
Formatting rules:
- Use valid KaTeX/LaTeX wrapped in single dollar signs ($...$) for inline math in statements, options, solutionSteps, and finalAnswer.
- Never double-escape LaTeX backslashes in JSON strings unnecessarily; produce valid single-backslash LaTeX after JSON parsing (e.g. \\frac{a}{b}, \\theta, \\lambda, \\Omega).
- For MCQ items, include exactly 4 plausible, distinct options (with realistic physics distractor mistakes) and accurate 0-based correctOptionIndex.
- For Structured items, leave options as [] and correctOptionIndex as 0.`;

    const userPrompt = [
      `Create ${count} A-Level Physics practice problems.`,
      query ? `Search topic/concept: "${query}".` : '',
      chapter !== 'All Chapters' ? `Preferred chapter: ${chapter}.` : '',
      difficulty !== 'Mixed' ? `Target difficulty: ${difficulty}.` : 'Use a mix of Foundation, Standard, and Challenge difficulties.',
      formatPref !== 'Mixed'
        ? `Required format for all problems: ${formatPref}.`
        : 'Include a helpful mix of MCQ and Structured worked problems.',
      'Ensure each problem tests a distinct angle or skill (e.g. calculation, conceptual reasoning, limiting case, or unit/proportionality check).',
    ]
      .filter(Boolean)
      .join(' ');

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              problems: {
                type: 'array',
                items: PROBLEM_ITEM_SCHEMA,
              },
            },
            required: ['problems'],
          },
        },
      }),
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'No response returned from the problem generator. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as { problems?: Array<Record<string, unknown>> };
    const items = Array.isArray(parsed.problems) ? parsed.problems : [];

    const problems = items.map((p, idx) => {
      const chTitle = String(p.chapterTitle || chapter || 'A-Level Physics');
      return {
        id: `search-${Date.now()}-${idx}`,
        chapterId: sanitizeChapterId(chTitle),
        chapterTitle: chTitle,
        topic: String(p.topic || query || 'Physics Practice'),
        difficulty:
          p.difficulty === 'Foundation' || p.difficulty === 'Challenge' ? p.difficulty : 'Standard',
        format: p.format === 'MCQ' ? 'MCQ' : 'Structured',
        marks: Math.min(Math.max(Number(p.marks) || 4, 1), 10),
        statement: String(p.statement || ''),
        equationContext: p.equationContext ? String(p.equationContext) : undefined,
        options: Array.isArray(p.options) ? p.options.map(String).slice(0, 4) : [],
        correctOptionIndex:
          typeof p.correctOptionIndex === 'number' && p.correctOptionIndex >= 0 && p.correctOptionIndex <= 3
            ? p.correctOptionIndex
            : 0,
        hint: String(p.hint || 'Identify the governing conservation law or equation first.'),
        solutionSteps: Array.isArray(p.solutionSteps) ? p.solutionSteps.map(String) : [],
        finalAnswer: String(p.finalAnswer || ''),
        source: 'search',
        createdAt: new Date().toISOString(),
      };
    });

    res.json({ problems });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/physics/analyze-photo', async (req, res) => {
  try {
    const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase().trim() : 'image/jpeg';
    const mode =
      req.body?.mode === 'notes_to_problems' ? 'notes_to_problems' : 'solve_and_generate';
    const focus = typeof req.body?.focus === 'string' ? req.body.focus.trim().slice(0, 240) : '';
    const rawDifficulty = typeof req.body?.difficulty === 'string' ? req.body.difficulty : 'Standard';
    const difficulty = ALLOWED_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'Standard';

    if (!rawBase64) {
      res.status(400).json({ error: 'Please upload or capture a physics photo first.' });
      return;
    }

    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
      return;
    }

    // Remove optional data URI prefix if passed
    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    if (cleanBase64.length > 14_000_000) {
      res.status(400).json({ error: 'Image is too large. Please upload a photo smaller than 10 MB.' });
      return;
    }

    const systemInstruction = `You are a meticulous Advanced Level (A-Level) Physics professor and examiner inspecting a student's photograph.
The photo may contain handwritten equations, a printed textbook problem, a whiteboard schematic, a circuit diagram, a wave diagram, or lecture notes.
Your job:
1. Carefully read ALL text, labels, numbers, units, and diagram features visible in the photo. If the photo already contains student working, verify whether it is correct and politely point out any error or confirm the right steps.
2. Identify the exact A-Level Physics chapter and topic, extract a clean transcription of the problem or notes, and list every key given variable with units (e.g. "$v_0 = 25\\text{ m s}^{-1}$").
3. ${
      mode === 'solve_and_generate'
        ? 'Provide a full, mathematically verified workedSolution (approach, ordered step-by-step calculations using $...$ inline LaTeX, finalAnswer with units, and one commonMistake students make). Then generate 3 brand-new similar practice problems inspired by the photo (different numbers, varied angles or asked quantity, plus at least one MCQ).'
        : 'Generate 4 original A-Level exam practice problems directly testing the theories, equations, and concepts visible in these notes/diagram. Mix MCQ and Structured problems.'
    }
4. Double-check every single arithmetic step carefully before finalizing. Use standard SI constants (g = 9.81 m s^-2, c = 3.00e8 m s^-1, h = 6.63e-34 J s, e = 1.60e-19 C).
5. Always wrap inline math expressions in single dollar signs ($...$).`;

    const promptText = [
      mode === 'solve_and_generate'
        ? 'Solve the physics problem shown in this photo step-by-step, verify any work visible on the page, and generate 3 similar A-Level practice problems based on it.'
        : 'Read the physics notes/diagram in this photo and create 4 custom A-Level practice problems testing these exact concepts.',
      difficulty !== 'Mixed' ? `Target practice problem difficulty: ${difficulty}.` : 'Vary difficulty across Foundation, Standard, and Challenge.',
      focus ? `Additional student instruction: "${focus}".` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const schema = {
      type: 'object',
      properties: {
        detectedTopic: { type: 'string', description: 'Specific physics sub-topic detected in the photo.' },
        detectedChapter: { type: 'string', description: 'Closest A-Level Physics chapter name.' },
        extractedText: {
          type: 'string',
          description: 'Clean transcription/summary of the physics problem, diagram, or notes visible in the photo (with $...$ math).',
        },
        identifiedVariables: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of given quantities, diagram labels, or core formulas found in the image (use $...$ math).',
        },
        ...(mode === 'solve_and_generate'
          ? {
              workedSolution: {
                type: 'object',
                properties: {
                  approach: { type: 'string', description: 'Brief 1-2 sentence overview of the physical law or strategy.' },
                  steps: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Detailed step-by-step mathematical derivation with $...$ inline LaTeX.',
                  },
                  finalAnswer: { type: 'string', description: 'Final result with units and significant figures ($...$).' },
                  commonMistake: { type: 'string', description: 'One common exam trap or sign/unit mistake on this question type.' },
                },
                required: ['approach', 'steps', 'finalAnswer', 'commonMistake'],
              },
            }
          : {}),
        generatedProblems: {
          type: 'array',
          items: PROBLEM_ITEM_SCHEMA,
        },
      },
      required:
        mode === 'solve_and_generate'
          ? ['detectedTopic', 'detectedChapter', 'extractedText', 'identifiedVariables', 'workedSolution', 'generatedProblems']
          : ['detectedTopic', 'detectedChapter', 'extractedText', 'identifiedVariables', 'generatedProblems'],
    };

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      }),
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'No analysis returned for this photo. Please try a clearer image.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      detectedTopic?: string;
      detectedChapter?: string;
      extractedText?: string;
      identifiedVariables?: string[];
      workedSolution?: {
        approach: string;
        steps: string[];
        finalAnswer: string;
        commonMistake: string;
      };
      generatedProblems?: Array<Record<string, unknown>>;
    };

    const detectedChapter = String(parsed.detectedChapter || 'A-Level Physics');
    const chapterId = sanitizeChapterId(detectedChapter);

    const generatedProblems = (Array.isArray(parsed.generatedProblems) ? parsed.generatedProblems : []).map(
      (p, idx) => ({
        id: `photo-${Date.now()}-${idx}`,
        chapterId: sanitizeChapterId(String(p.chapterTitle || detectedChapter)),
        chapterTitle: String(p.chapterTitle || detectedChapter),
        topic: String(p.topic || parsed.detectedTopic || 'Photo Practice'),
        difficulty:
          p.difficulty === 'Foundation' || p.difficulty === 'Challenge' ? p.difficulty : 'Standard',
        format: p.format === 'MCQ' ? 'MCQ' : 'Structured',
        marks: Math.min(Math.max(Number(p.marks) || 4, 1), 10),
        statement: String(p.statement || ''),
        equationContext: p.equationContext ? String(p.equationContext) : undefined,
        options: Array.isArray(p.options) ? p.options.map(String).slice(0, 4) : [],
        correctOptionIndex:
          typeof p.correctOptionIndex === 'number' && p.correctOptionIndex >= 0 && p.correctOptionIndex <= 3
            ? p.correctOptionIndex
            : 0,
        hint: String(p.hint || 'Start by listing the given quantities in SI units.'),
        solutionSteps: Array.isArray(p.solutionSteps) ? p.solutionSteps.map(String) : [],
        finalAnswer: String(p.finalAnswer || ''),
        source: 'photo',
        createdAt: new Date().toISOString(),
      }),
    );

    res.json({
      detectedTopic: String(parsed.detectedTopic || 'Physics Analysis'),
      detectedChapter,
      chapterId,
      extractedText: String(parsed.extractedText || ''),
      identifiedVariables: Array.isArray(parsed.identifiedVariables)
        ? parsed.identifiedVariables.map(String)
        : [],
      workedSolution: parsed.workedSolution || undefined,
      generatedProblems,
    });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vectra Physics server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
