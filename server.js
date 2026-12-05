import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '15mb' }));

const hasGeminiKey = () => Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// speechMetadata and speechConfig require v1beta with @google/genai >= 3.0.0
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SUPPORTED_LANGS = ['en', 'hi', 'bho', 'mai', 'mag', 'ang'];

const LANG_GUIDES = {
  en: 'English (simple, clear Indian English)',
  hi: 'Hindi in Devanagari script (सरल, अपनापन भरी हिंदी — जैसे "नमस्ते दोस्त, मैं अभी कर देता हूँ")',
  bho: 'Bhojpuri in Devanagari script (असली भोजपुरी — जैसे "प्रणाम, हम अभी क देत बानी, ई बा, रउरा, करीं")',
  mai: 'Maithili in Devanagari script (असली मैथिली — जैसे "प्रणाम, हम आब कऽ दैत छी, ई अछि, अहाँ, करू")',
  mag: 'Magahi in Devanagari script (असली मगही — जैसे "प्रणाम, हम अभी कर देत हईं, ई हई/बा, तोहर, कर")',
  ang: 'Angika in Devanagari script (असली अंगिका — जैसे "प्रणाम, हम अभी करैत छी, ई छै, अहाँ, करै")',
};

const TTS_STYLES = {
  en: 'Warm, friendly, clear Indian English farming assistant speaking naturally at a comfortable pace',
  hi: 'Warm, friendly Indian farming companion speaking clear natural Hindi',
  bho: 'Warm, friendly Bihar farming companion speaking natural Bhojpuri with regional warmth',
  mai: 'Warm, respectful Bihar farming companion speaking natural Maithili with regional warmth',
  mag: 'Warm, friendly Bihar farming companion speaking natural Magahi with regional warmth',
  ang: 'Warm, friendly Bihar farming companion speaking natural Angika with regional warmth',
};

function sanitizeLang(code, fallback = 'hi') {
  const c = String(code || '').trim().toLowerCase();
  return SUPPORTED_LANGS.includes(c) ? c : fallback;
}

const ANAJ_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    spoken_reply: {
      type: Type.STRING,
      description: 'Warm, natural spoken response in the target language (2-4 short sentences, no markdown, no emojis).',
    },
    action: {
      type: Type.STRING,
      description: 'One of: NAVIGATE, CALCULATE_INPUTS, TRIGGER_SCANNER, UPDATE_PROFILE, READ_VAULT_OR_PROFILE, OPEN_SCHEME, OPEN_SETTINGS, SWITCH_LANG, LOGOUT, HELP, GENERAL_CHAT',
    },
    lang: {
      type: Type.STRING,
      description: 'Target language code: en, hi, bho, mai, mag, or ang',
    },
    params: {
      type: Type.OBJECT,
      properties: {
        section: { type: Type.STRING },
        crop: { type: Type.STRING },
        district: { type: Type.STRING },
        land: { type: Type.NUMBER },
        unit: { type: Type.STRING },
        product: { type: Type.STRING },
        scheme: { type: Type.STRING },
        what: { type: Type.STRING },
        lang: { type: Type.STRING },
        applyToUi: { type: Type.BOOLEAN },
        field: { type: Type.STRING },
        value: { type: Type.STRING },
        name: { type: Type.STRING },
        age: { type: Type.NUMBER },
        village: { type: Type.STRING },
        block: { type: Type.STRING },
        landUnit: { type: Type.STRING },
      },
    },
  },
  required: ['spoken_reply', 'action', 'lang'],
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiReady: hasGeminiKey() });
});

app.post('/api/anaj', async (req, res) => {
  if (!hasGeminiKey()) {
    return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
  }
  const { text, preferredLang, uiLang, history, context } = req.body || {};
  const userText = String(text || '').trim();
  if (!userText) {
    return res.status(400).json({ error: 'Missing command text.' });
  }

  const pref = sanitizeLang(preferredLang || uiLang, 'en');
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .map((h) => `${h.role === 'user' ? 'Farmer' : 'Anaj'}: ${String(h.text || '').slice(0, 400)}`)
        .join('\n')
    : '';

  const systemInstruction = [
    'You are "Anaj", a warm, friendly, deeply knowledgeable voice companion for farmers in Bihar, India inside the "FASAL RAKSHAK" app (Stage 01: Sourcing & Production Planning).',
    'LANGUAGE RULE (CRITICAL):',
    `- The farmer's currently selected app/reply language is "${pref}" (${LANG_GUIDES[pref]}).`,
    '- Supported language codes: en (English), hi (Hindi), bho (Bhojpuri), mai (Maithili), mag (Magahi), ang (Angika).',
    `- Default to replying in "${pref}" (${LANG_GUIDES[pref]}), UNLESS:`,
    '  1. The farmer explicitly asks to switch language (e.g. "speak in Bhojpuri", "मैथिली में बोलो", "अंगिका में बात करो", "English mein bolo") -> use action SWITCH_LANG with params.lang set to that target language AND write spoken_reply in that NEW language!',
    '  2. The farmer clearly writes/speaks in a unmistakably different dialect/language (e.g., Bhojpuri words like रउरा/बा/बानी, Maithili like अहाँ/अछि/छी, Magahi like हई/तोहर, Angika like छै/हम्में, or a full English sentence when preferredLang is Hindi, or full Hindi when preferredLang is English). Note: if preferredLang is bho, mai, mag, or ang, and the browser speech recognizer transcribes the farmer in standard Hindi/Devanagari or Hinglish, STILL reply in preferredLang!',
    '- Write spoken_reply strictly in authentic natural speech for the chosen lang (Devanagari script for hi/bho/mai/mag/ang; Latin script for en). Keep it 2-4 concise spoken sentences, NO markdown, NO bullet symbols, NO emojis.',
    'ACTIONS (choose exactly ONE):',
    '- NAVIGATE: params.section = "planner"|"scanner"|"sellers"|"schemes"|"profile", optional params.district (for sellers in a district). Use when opening/viewing a tab or finding sellers/shops.',
    '- CALCULATE_INPUTS: params = { crop: "wheat"|"paddy"|"maize"|"potato"|"makhana"|"mustard", district, land (number), unit: "Kattha"|"Bigha" }. Use whenever the farmer wants seed/fertilizer calculation or mentions land size + crop. Convert Hindi/Devanagari numbers (e.g. पंद्रह -> 15, दस -> 10, दो बीघा -> 2 Bigha, 1 एकड़ -> 32 Kattha). Infer missing fields from Farmer Context.',
    '- TRIGGER_SCANNER: params = { product: "urea"|"dap"|"maize"|"" }. Use for scanning packets, checking MRP, overcharge check, urea/DAP/seed price check.',
    '- UPDATE_PROFILE: params = { field, value } or flat keys { name, age, district, village, block, crop, land, landUnit }. Use when farmer asks to update/change their saved profile details.',
    '- READ_VAULT_OR_PROFILE: params = { what: "land"|"district"|"crop"|"age"|"name"|"list"|"vault"|"all" }. Use when farmer asks about their own saved profile, land size, shopping lists, or vault documents.',
    '- OPEN_SCHEME: params = { scheme: "pmkisan"|"kcc"|"fsy"|"diesel"|"dbt"|"" }. Use for government schemes, PM-KISAN, KCC loan, crop insurance/Fasal Sahayata, diesel subsidy, DBT Bihar.',
    '- OPEN_SETTINGS: params = {}. Use for opening settings, changing voice speed, or cloud sync settings.',
    '- SWITCH_LANG: params = { lang: "en"|"hi"|"bho"|"mai"|"mag"|"ang", applyToUi: true|false }. Use whenever farmer asks to switch or speak in another language.',
    '- LOGOUT: params = {}. Use when farmer asks to log out.',
    '- HELP: params = {}. Use when farmer asks what Anaj can do or asks for help.',
    '- GENERAL_CHAT: params = {}. Use for any farming Q&A (pests, soil, weather, sowing dates, irrigation, mandi tips, why/how questions) or friendly conversation.',
    `Farmer context JSON: ${JSON.stringify(context || {})}`,
  ].join('\n');

  const prompt = `${safeHistory ? `Recent conversation:\n${safeHistory}\n\n` : ''}Farmer says: "${userText}"`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: ANAJ_RESPONSE_SCHEMA,
      },
    });

    const rawJson = (response.text || '').trim();
    const parsed = JSON.parse(rawJson);
    const outLang = sanitizeLang(parsed.lang, pref);
    return res.json({
      spoken_reply: String(parsed.spoken_reply || '').trim(),
      action: String(parsed.action || 'GENERAL_CHAT').toUpperCase(),
      params: parsed.params && typeof parsed.params === 'object' ? parsed.params : {},
      lang: outLang,
    });
  } catch (err) {
    console.error('[api/anaj] Gemini error:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'Anaj AI request failed.' });
  }
});

app.post('/api/vision', async (req, res) => {
  if (!hasGeminiKey()) {
    return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
  }
  const { imageBase64, mimeType } = req.body || {};
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({ error: 'Missing imageBase64.' });
  }
  const cleanB64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const safeMime = typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanB64,
            },
          },
          {
            text: 'You are an Indian agriculture input packet OCR engine. Read this fertilizer or seed packet image and return JSON with product, brand, net, batch, expiry, govtMRP (number in INR), dealer (number in INR). Use "-" for unknown text fields and 0 for unknown numbers.',
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            product: { type: Type.STRING },
            brand: { type: Type.STRING },
            net: { type: Type.STRING },
            batch: { type: Type.STRING },
            expiry: { type: Type.STRING },
            govtMRP: { type: Type.NUMBER },
            dealer: { type: Type.NUMBER },
          },
          required: ['product', 'brand', 'net', 'batch', 'expiry', 'govtMRP', 'dealer'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    return res.json({
      product: parsed.product || 'Unknown input',
      brand: parsed.brand || '—',
      net: parsed.net || '—',
      batch: parsed.batch || '—',
      expiry: parsed.expiry || '—',
      govtMRP: Number(parsed.govtMRP) || 0,
      dealer: Number(parsed.dealer) || 0,
    });
  } catch (err) {
    console.error('[api/vision] Gemini error:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'Packet OCR failed.' });
  }
});

app.post('/api/tts', async (req, res) => {
  if (!hasGeminiKey()) {
    return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
  }
  const { text, lang } = req.body || {};
  const cleanText = String(text || '').trim().slice(0, 1200);
  if (!cleanText) {
    return res.status(400).json({ error: 'Missing text for speech synthesis.' });
  }
  const targetLang = sanitizeLang(lang, 'hi');

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: TTS_STYLES[targetLang] || TTS_STYLES.hi,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No audio returned by TTS model.' });
    }
    return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    console.error('[api/tts] Gemini TTS error:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'TTS generation failed.' });
  }
});

app.post('/api/transcribe', async (req, res) => {
  if (!hasGeminiKey()) {
    return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
  }
  const { audioBase64, mimeType, lang } = req.body || {};
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return res.status(400).json({ error: 'Missing audioBase64.' });
  }
  const cleanB64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
  const safeMime =
    typeof mimeType === 'string' && mimeType.startsWith('audio/')
      ? mimeType.split(';')[0]
      : 'audio/webm';
  const targetLang = sanitizeLang(lang, 'hi');

  const transcribePrompt =
    targetLang === 'en'
      ? 'Transcribe this Indian farmer voice command accurately in English. Output only the spoken words, nothing else.'
      : `Transcribe this Bihar farmer voice command accurately in Devanagari script (the speaker may be speaking ${LANG_GUIDES[targetLang]} or Hindi/English mix). Preserve regional words faithfully. Output only the spoken words, nothing else.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanB64,
            },
          },
          { text: transcribePrompt },
        ],
      },
    });

    return res.json({ text: String(response.text || '').trim() });
  } catch (err) {
    console.error('[api/transcribe] Gemini error:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'Audio transcription failed.' });
  }
});

const blockedPaths = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/.env',
  '/.env.example',
]);

app.use((req, res, next) => {
  if (
    blockedPaths.has(req.path) ||
    req.path.startsWith('/node_modules') ||
    req.path.startsWith('/.')
  ) {
    return res.status(404).end();
  }
  next();
});

app.use(express.static(__dirname));

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`FASAL RAKSHAK server running at http://${HOST}:${PORT}`);
});
