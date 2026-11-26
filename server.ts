import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.1-flash-lite';

const CATEGORIES = [
  'Electronics',
  'Bags',
  'Clothing',
  'Keys',
  'ID/Cards',
  'Books',
  'Bottles',
  'Accessories',
  'Other',
];

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseInlineImage(imageRef?: string): { mimeType: string; data: string } | null {
  if (!imageRef || typeof imageRef !== 'string') return null;

  // Handle data URLs (base64 uploaded by client)
  const dataUrlMatch = imageRef.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return { mimeType: dataUrlMatch[1], data: dataUrlMatch[2] };
  }

  // Handle seeded local asset paths under /src/assets/images/
  if (imageRef.startsWith('/src/assets/images/') && !imageRef.includes('..')) {
    const safeName = path.basename(imageRef);
    const candidatePaths = [
      path.resolve(__dirname, 'src/assets/images', safeName),
      path.resolve(__dirname, 'dist/src/assets/images', safeName),
    ];
    for (const filePath of candidatePaths) {
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        const ext = path.extname(safeName).toLowerCase();
        const mimeType =
          ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
        return { mimeType, data: buffer.toString('base64') };
      }
    }
  }

  return null;
}

function safeParseJson<T>(raw: string | undefined, fallbackError: string): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

function formatGeminiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; status?: string } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Raw message is already plain text
  }
  return raw || fallback;
}

async function generateWithModelFallback<T>(
  runner: (model: string, useLowThinking: boolean) => Promise<T>
): Promise<T> {
  const attempts: Array<{ model: string; useLowThinking: boolean; delayMs: number }> = [
    { model: PRIMARY_GEMINI_MODEL, useLowThinking: true, delayMs: 0 },
    { model: PRIMARY_GEMINI_MODEL, useLowThinking: true, delayMs: 700 },
    { model: FALLBACK_GEMINI_MODEL, useLowThinking: false, delayMs: 250 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
    }
    try {
      return await runner(attempt.model, attempt.useLowThinking);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry auth or malformed request errors
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        throw err;
      }
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Multimodal Image Analysis
  app.post('/api/ai/analyze-image', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Missing imageBase64 payload.' });
        return;
      }

      const rawBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;
      const resolvedMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const ai = getGenAIClient();

      const prompt = `Analyze this photograph of a lost or found university campus item.
Extract structured metadata so a student can file an accurate Lost & Found report.
Choose category strictly from: ${CATEGORIES.join(', ')}.
Be observant of colors, brand logos/names (or "Unknown" if not visible), material, approximate size (e.g. "Compact", "Medium", "32 oz", "14-inch"), and every distinguishing visual feature (stickers, patches, scratches, keychains, tags, text, engravings, tabs, lanyards).
Write a crisp 1-2 sentence natural-language description of the item.`;

      const response = await generateWithModelFallback((model, useLowThinking) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: resolvedMime,
                  data: rawBase64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                suggestedTitle: {
                  type: Type.STRING,
                  description: 'Concise 3-7 word item title (e.g. Black Nylon Backpack with Space Patch)',
                },
                category: {
                  type: Type.STRING,
                  description: `One of: ${CATEGORIES.join(', ')}`,
                },
                colors: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Primary and secondary colors observed on the item',
                },
                brand: {
                  type: Type.STRING,
                  description: 'Brand name if visible or recognizable, otherwise Unknown',
                },
                material: {
                  type: Type.STRING,
                  description: 'Primary material (e.g. Nylon, Aluminum, Leather, Stainless Steel, Silicone, Paper)',
                },
                size: {
                  type: Type.STRING,
                  description: 'Estimated size or capacity (e.g. Medium, Compact, 14-inch, 32oz)',
                },
                distinguishingFeatures: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Specific unique marks, stickers, patches, scratches, text, keychains, or engravings',
                },
                description: {
                  type: Type.STRING,
                  description: 'A clear 1-2 sentence natural-language description of the item',
                },
              },
              required: [
                'suggestedTitle',
                'category',
                'colors',
                'brand',
                'material',
                'size',
                'distinguishingFeatures',
                'description',
              ],
            },
          },
        })
      );

      const parsed = safeParseJson<{
        suggestedTitle: string;
        category: string;
        colors: string[];
        brand: string;
        material: string;
        size: string;
        distinguishingFeatures: string[];
        description: string;
      }>(response.text, 'Empty response from Gemini image analysis.');

      // Normalize category against allowed set
      const matchedCategory =
        CATEGORIES.find((c) => c.toLowerCase() === parsed.category?.toLowerCase()) ??
        'Other';

      res.json({
        ...parsed,
        category: matchedCategory,
        colors: Array.isArray(parsed.colors) ? parsed.colors.filter(Boolean) : [],
        distinguishingFeatures: Array.isArray(parsed.distinguishingFeatures)
          ? parsed.distinguishingFeatures.filter(Boolean)
          : [],
      });
    } catch (err) {
      console.error('Error in /api/ai/analyze-image:', err);
      const message = formatGeminiError(err, 'Failed to analyze image with Gemini.');
      res.status(502).json({ error: message });
    }
  });

  // 2. AI Matching Engine (scores source report against opposite-type candidates)
  app.post('/api/ai/score-matches', async (req, res) => {
    try {
      const { sourceReport, candidates } = req.body as {
        sourceReport?: Record<string, unknown>;
        candidates?: Array<Record<string, unknown>>;
      };

      if (!sourceReport || !Array.isArray(candidates)) {
        res.status(400).json({ error: 'Missing sourceReport or candidates array.' });
        return;
      }

      if (candidates.length === 0) {
        res.json({ matches: [] });
        return;
      }

      const ai = getGenAIClient();

      // Build multimodal parts: source image + up to 5 candidate images (prioritizing same category)
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      const sourceImg = parseInlineImage(sourceReport.imageUrl as string | undefined);

      const sanitizedSource = {
        id: sourceReport.id,
        type: sourceReport.type,
        title: sourceReport.title,
        category: sourceReport.category,
        colors: sourceReport.colors,
        brand: sourceReport.brand,
        material: sourceReport.material,
        size: sourceReport.size,
        distinguishingFeatures: sourceReport.distinguishingFeatures,
        description: sourceReport.description,
        location: sourceReport.location,
        dateTime: sourceReport.dateTime,
        notes: sourceReport.notes,
      };

      const sanitizedCandidates = candidates.map((c) => ({
        id: c.id,
        type: c.type,
        title: c.title,
        category: c.category,
        colors: c.colors,
        brand: c.brand,
        material: c.material,
        size: c.size,
        distinguishingFeatures: c.distinguishingFeatures,
        description: c.description,
        location: c.location,
        dateTime: c.dateTime,
        notes: c.notes,
      }));

      parts.push({
        text: `You are CampusFind's AI Lost & Found Matching Engine for a university campus.
Compare the SOURCE report against EACH candidate opposite-type report below and assign an honest match likelihood score from 0 to 100.

Scoring criteria:
- Category match (different unrelated categories like Backpack vs Water Bottle MUST score below 25)
- Color(s), brand, material, and size alignment
- Distinguishing features (patches, stickers, scratches, carabiners, lanyards, tabs, engravings)
- Visual similarity when photos are attached
- Campus location proximity (nearby campus buildings or transit paths)
- Date plausibility (found item is normally discovered on or after the lost date, or within a tight window if dates were approximate)

SOURCE REPORT:
${JSON.stringify(sanitizedSource, null, 2)}`,
      });

      if (sourceImg) {
        parts.push({ text: 'SOURCE REPORT PHOTO:' });
        parts.push({ inlineData: sourceImg });
      }

      // Attach photos for candidates in the same category (or up to 4 candidates total) for visual verification
      const sameCategoryIds = new Set(
        candidates
          .filter(
            (c) =>
              String(c.category ?? '').toLowerCase() ===
              String(sourceReport.category ?? '').toLowerCase()
          )
          .map((c) => String(c.id))
      );

      let attachedPhotoCount = 0;
      for (const candidate of candidates) {
        if (attachedPhotoCount >= 4) break;
        const isPriority = sameCategoryIds.has(String(candidate.id)) || candidates.length <= 4;
        if (!isPriority) continue;
        const img = parseInlineImage(candidate.imageUrl as string | undefined);
        if (img) {
          parts.push({
            text: `CANDIDATE PHOTO for candidateId="${String(candidate.id)}" (${String(candidate.title ?? '')}):`,
          });
          parts.push({ inlineData: img });
          attachedPhotoCount++;
        }
      }

      parts.push({
        text: `CANDIDATE REPORTS TO SCORE:
${JSON.stringify(sanitizedCandidates, null, 2)}

Return a JSON object containing a "results" array with one entry per candidateId, including:
- candidateId (exact string id from candidate)
- score (integer 0-100)
- reasoning (concise 1-2 sentence explanation citing specific visual, attribute, location, or timing clues)
- matching_attributes (array of short concrete strings like "Black nylon material", "Circular space patch", "Science Library proximity")`,
      });

      const response = await generateWithModelFallback((model, useLowThinking) =>
        ai.models.generateContent({
          model,
          contents: { parts },
          config: {
            ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                results: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      candidateId: { type: Type.STRING },
                      score: { type: Type.INTEGER },
                      reasoning: { type: Type.STRING },
                      matching_attributes: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['candidateId', 'score', 'reasoning', 'matching_attributes'],
                  },
                },
              },
              required: ['results'],
            },
          },
        })
      );

      const parsed = safeParseJson<{
        results: Array<{
          candidateId: string;
          score: number;
          reasoning: string;
          matching_attributes: string[];
        }>;
      }>(response.text, 'Empty response from Gemini matching engine.');

      const normalized = (parsed.results ?? []).map((r) => ({
        candidateId: String(r.candidateId),
        score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))),
        reasoning: String(r.reasoning ?? '').trim(),
        matching_attributes: Array.isArray(r.matching_attributes)
          ? r.matching_attributes.map(String).filter(Boolean)
          : [],
      }));

      res.json({ matches: normalized });
    } catch (err) {
      console.error('Error in /api/ai/score-matches:', err);
      const message = formatGeminiError(err, 'Failed to score matches with Gemini.');
      res.status(502).json({ error: message });
    }
  });

  // 3. Natural Language Search Parser
  app.post('/api/ai/parse-search', async (req, res) => {
    try {
      const { query, availableLocations, todayIso } = req.body as {
        query?: string;
        availableLocations?: string[];
        todayIso?: string;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }

      const ai = getGenAIClient();
      const today = todayIso || new Date().toISOString().slice(0, 10);

      const prompt = `Convert this university Lost & Found natural-language search query into structured filter fields.
Today's date is ${today}.
Allowed categories: ${CATEGORIES.join(', ')} (or empty string if not specified).
Allowed types: "lost", "found", or "" (if unspecified).
Allowed statuses: "Pending Review", "Active", "Matched", "Claimed", "Returned", "Rejected", or "".
Known campus locations include: ${(availableLocations ?? []).join(', ')}.

User query: "${query.trim()}"

Extract:
- keywords: core item nouns or distinguishing descriptors (e.g. "wallet", "backpack nasa patch", "airpods carabiner") without stop words like "lost near" or "last week"
- type: "lost" | "found" | ""
- category: matching allowed category or ""
- color: primary color mentioned or ""
- location: matched campus location keyword (e.g. "Library", "Student Union", "Engineering") or ""
- dateFrom: YYYY-MM-DD if relative or explicit timeframe mentioned (e.g. "last week" -> 7-14 days before ${today}, "yesterday" -> 1 day before ${today}), else ""
- dateTo: YYYY-MM-DD if bounded timeframe mentioned, else ""
- status: matching status or ""
- interpretationSummary: short 1-sentence plain-English summary of the applied filters`;

      const response = await generateWithModelFallback((model, useLowThinking) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                keywords: { type: Type.STRING },
                type: { type: Type.STRING },
                category: { type: Type.STRING },
                color: { type: Type.STRING },
                location: { type: Type.STRING },
                dateFrom: { type: Type.STRING },
                dateTo: { type: Type.STRING },
                status: { type: Type.STRING },
                interpretationSummary: { type: Type.STRING },
              },
              required: [
                'keywords',
                'type',
                'category',
                'color',
                'location',
                'dateFrom',
                'dateTo',
                'status',
                'interpretationSummary',
              ],
            },
          },
        })
      );

      const parsed = safeParseJson<{
        keywords: string;
        type: string;
        category: string;
        color: string;
        location: string;
        dateFrom: string;
        dateTo: string;
        status: string;
        interpretationSummary: string;
      }>(response.text, 'Empty response from Gemini search parser.');

      res.json(parsed);
    } catch (err) {
      console.error('Error in /api/ai/parse-search:', err);
      const message = formatGeminiError(err, 'Failed to parse search query with Gemini.');
      res.status(502).json({ error: message });
    }
  });

  // Mount Vite in development or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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
    console.log(`CampusFind server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
