'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_API_BASE = 'https://api.sarvam.ai';

const SARVAM_MODELS = {
  chat: 'sarvam-105b',
  conversations: 'sarvam-105b-conversations',
  decisions: 'sarvam-prism',
  tts: 'bulbul:v4-flash',
  ttsFallback: 'bulbul:v3',
  stt: 'saaras:v4',
  translate: 'sarvam-translate:v1',
  colloquialTranslate: 'mayura:v1',
};

const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', name: 'English (India)' },
  { code: 'hi-IN', name: 'Hindi' },
  { code: 'bn-IN', name: 'Bengali' },
  { code: 'gu-IN', name: 'Gujarati' },
  { code: 'kn-IN', name: 'Kannada' },
  { code: 'ml-IN', name: 'Malayalam' },
  { code: 'mr-IN', name: 'Marathi' },
  { code: 'od-IN', name: 'Odia' },
  { code: 'pa-IN', name: 'Punjabi' },
  { code: 'ta-IN', name: 'Tamil' },
  { code: 'te-IN', name: 'Telugu' },
];

const DEFAULT_SPEAKERS = [
  { id: 'simran_en_customer', label: 'Simran (EN Warm)', model: 'bulbul:v4-flash' },
  { id: 'shubh_enhi_ads', label: 'Shubh (EN/HI Expressive)', model: 'bulbul:v4-flash' },
  { id: 'shubh_en_narration', label: 'Shubh (Narration)', model: 'bulbul:v4-flash' },
  { id: 'aditya_hi_conversational', label: 'Aditya (HI Conversational)', model: 'bulbul:v4-flash' },
  { id: 'ritu_hi_conversation', label: 'Ritu (HI Conversational)', model: 'bulbul:v4-flash' },
  { id: 'ashwin_en_sports_energetic', label: 'Ashwin (Energetic Coach)', model: 'bulbul:v4-flash' },
  { id: 'pooja_gu_conversational', label: 'Pooja (GU Conversational)', model: 'bulbul:v4-flash' },
  { id: 'roopa_bn_conversational', label: 'Roopa (BN Conversational)', model: 'bulbul:v4-flash' },
  { id: 'shubh', label: 'Shubh (Bulbul v3 Universal)', model: 'bulbul:v3' },
  { id: 'priya', label: 'Priya (Bulbul v3 Universal)', model: 'bulbul:v3' },
];

/**
 * Loads KEY=VALUE pairs from a .env file into process.env without overriding
 * variables that are already defined in the process environment.
 */
function loadDotEnv(envPath) {
  if (!envPath || !fs.existsSync(envPath)) return false;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
  return true;
}

function getApiBase(apiBase) {
  return String(apiBase || process.env.SARVAM_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, '');
}

function authHeaders(apiKey) {
  return {
    'Content-Type': 'application/json',
    'api-subscription-key': apiKey,
    Authorization: `Bearer ${apiKey}`,
  };
}

/**
 * Parses JSON from LLM outputs that may include <think> blocks or markdown fences.
 */
function parseJsonFromLLM(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) return null;
  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  cleaned = cleaned
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function chatCompletion({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  model = SARVAM_MODELS.chat,
  messages,
  temperature = 0.3,
  maxTokens = 800,
  reasoningEffort,
  timeoutMs = 15000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const body = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  };
  if (reasoningEffort && model === 'sarvam-105b') {
    body.reasoning_effort = reasoningEffort;
  }
  const res = await fetchImpl(`${getApiBase(apiBase)}/v1/chat/completions`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam chat HTTP ${res.status}`);
  }
  const content = data?.choices?.[0]?.message?.content || '';
  return {
    content: String(content).trim(),
    reasoning: data?.choices?.[0]?.message?.reasoning_content || null,
    model: data?.model || model,
    usage: data?.usage || null,
    raw: data,
  };
}

/**
 * Calibrated probabilistic decisions using sarvam-prism (/v2/systemone).
 * Supports question types: noul, choice, score.
 */
async function decide({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  model = SARVAM_MODELS.decisions,
  state,
  questions,
  timeoutMs = 15000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const res = await fetchImpl(`${getApiBase(apiBase)}/v2/systemone`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify({ model, state, questions }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam Prism HTTP ${res.status}`);
  }
  return data;
}

/**
 * Text-to-Speech using Bulbul v4 Flash (with automatic fallback to Bulbul v3).
 */
async function textToSpeech({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  text,
  languageCode = 'en-IN',
  speaker = 'simran_en_customer',
  model = SARVAM_MODELS.tts,
  pace = 1.0,
  enablePreprocessing = true,
  timeoutMs = 15000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const cleanText = String(text || '').trim().slice(0, 2400);
  if (!cleanText) {
    throw new Error('Text is required for TTS.');
  }

  const attempt = async (targetModel, targetSpeaker) => {
    const res = await fetchImpl(`${getApiBase(apiBase)}/text-to-speech`, {
      method: 'POST',
      headers: authHeaders(apiKey),
      body: JSON.stringify({
        text: cleanText,
        language_code: languageCode,
        speaker: targetSpeaker,
        model: targetModel,
        pace: Math.max(0.5, Math.min(2.0, Number(pace) || 1.0)),
        enable_preprocessing: Boolean(enablePreprocessing),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || data?.message || `Sarvam TTS HTTP ${res.status}`);
    }
    const audioBase64 = Array.isArray(data?.audios) ? data.audios[0] : null;
    if (!audioBase64) {
      throw new Error('Sarvam TTS returned no audio.');
    }
    return {
      audioBase64,
      mimeType: 'audio/wav',
      model: targetModel,
      speaker: targetSpeaker,
      languageCode,
    };
  };

  try {
    return await attempt(model, speaker);
  } catch (err) {
    if (model !== SARVAM_MODELS.ttsFallback) {
      return await attempt(SARVAM_MODELS.ttsFallback, 'shubh');
    }
    throw err;
  }
}

/**
 * Speech-to-Text using Saaras v4 (/speech-to-text multipart form).
 */
async function speechToText({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  audioBase64,
  mimeType = 'audio/webm',
  filename = 'recording.webm',
  model = SARVAM_MODELS.stt,
  mode = 'transcribe',
  languageCode = 'unknown',
  keyterms,
  timeoutMs = 20000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const cleanB64 = String(audioBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanB64) {
    throw new Error('Audio payload is required for STT.');
  }
  const bytes = Buffer.from(cleanB64, 'base64');
  const form = new FormData();
  form.append('model', model);
  form.append('mode', mode);
  if (languageCode) form.append('language_code', languageCode);
  if (Array.isArray(keyterms) && keyterms.length > 0) {
    form.append('keyterms', JSON.stringify(keyterms.slice(0, 20)));
  }
  form.append('file', new Blob([bytes], { type: mimeType }), filename);

  const res = await fetchImpl(`${getApiBase(apiBase)}/speech-to-text`, {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam STT HTTP ${res.status}`);
  }
  return {
    transcript: data?.transcript || '',
    languageCode: data?.language_code || languageCode,
    model,
    mode,
  };
}

/**
 * Translation using Sarvam Translate v1 or Mayura v1.
 */
async function translateText({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  input,
  sourceLanguageCode = 'auto',
  targetLanguageCode = 'hi-IN',
  model = SARVAM_MODELS.translate,
  mode = 'formal',
  timeoutMs = 15000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const cleanInput = String(input || '').trim();
  if (!cleanInput) throw new Error('Input text is required for translation.');

  const payload = {
    input: cleanInput,
    source_language_code: sourceLanguageCode,
    target_language_code: targetLanguageCode,
    model,
  };
  if (model === 'mayura:v1') {
    payload.mode = mode;
  }

  const res = await fetchImpl(`${getApiBase(apiBase)}/translate`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam Translate HTTP ${res.status}`);
  }
  return {
    translatedText: data?.translated_text || '',
    sourceLanguageCode: data?.source_language_code || sourceLanguageCode,
    targetLanguageCode,
    model,
  };
}

async function identifyLanguage({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  input,
  timeoutMs = 10000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const res = await fetchImpl(`${getApiBase(apiBase)}/text-lid`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify({ input: String(input || '').trim() }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam LID HTTP ${res.status}`);
  }
  return {
    languageCode: data?.language_code || 'en-IN',
    scriptCode: data?.script_code || null,
  };
}

async function transliterateText({
  apiKey,
  apiBase,
  fetchImpl = globalThis.fetch,
  input,
  sourceLanguageCode = 'en-IN',
  targetLanguageCode = 'hi-IN',
  spokenForm = false,
  timeoutMs = 10000,
}) {
  if (!apiKey || typeof fetchImpl !== 'function') {
    throw new Error('SARVAM_API_KEY not configured.');
  }
  const res = await fetchImpl(`${getApiBase(apiBase)}/transliterate`, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify({
      input: String(input || '').trim(),
      source_language_code: sourceLanguageCode,
      target_language_code: targetLanguageCode,
      spoken_form: Boolean(spokenForm),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || data?.message || `Sarvam Transliterate HTTP ${res.status}`);
  }
  return {
    transliteratedText: data?.transliterated_text || '',
    sourceLanguageCode: data?.source_language_code || sourceLanguageCode,
    targetLanguageCode,
  };
}

function readJsonPayload(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendSarvamJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

/**
 * Handles /api/sarvam/* routes uniformly across all hackathon apps.
 * Returns true if the request was handled, false otherwise.
 */
async function handleSarvamRoutes(req, res, pathname, method, options = {}) {
  if (!pathname.startsWith('/api/sarvam/')) return false;

  const apiKey = (
    options.apiKey !== undefined ? options.apiKey : process.env.SARVAM_API_KEY || ''
  ).trim();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const apiBase = options.apiBase;
  const appName = options.appName || 'Sarvam App';
  const appRole = options.appRole || 'helpful AI assistant';

  if (pathname === '/api/sarvam/capabilities' && method === 'GET') {
    sendSarvamJson(res, 200, {
      ok: true,
      appName,
      configured: Boolean(apiKey),
      models: SARVAM_MODELS,
      languages: SUPPORTED_LANGUAGES,
      speakers: DEFAULT_SPEAKERS,
      endpoints: [
        'POST /api/sarvam/copilot',
        'POST /api/sarvam/tts',
        'POST /api/sarvam/stt',
        'POST /api/sarvam/translate',
        'POST /api/sarvam/decide',
      ],
    });
    return true;
  }

  if (pathname === '/api/sarvam/tts' && method === 'POST') {
    const body = await readJsonPayload(req);
    const text = String(body.text || '').trim();
    if (!text) {
      sendSarvamJson(res, 400, { error: 'text is required.' });
      return true;
    }
    if (!apiKey) {
      sendSarvamJson(res, 200, {
        provider: 'browser-fallback',
        audioBase64: null,
        text,
        languageCode: body.languageCode || 'en-IN',
        note: 'SARVAM_API_KEY not configured; use browser speech synthesis.',
      });
      return true;
    }
    try {
      const result = await textToSpeech({
        apiKey,
        apiBase,
        fetchImpl,
        text,
        languageCode: body.languageCode || 'en-IN',
        speaker: body.speaker || 'simran_en_customer',
        model: body.model || SARVAM_MODELS.tts,
        pace: body.pace || 1.0,
      });
      sendSarvamJson(res, 200, { provider: 'sarvam', ...result });
    } catch (err) {
      sendSarvamJson(res, 502, { error: err.message });
    }
    return true;
  }

  if (pathname === '/api/sarvam/stt' && method === 'POST') {
    const body = await readJsonPayload(req);
    if (!body.audioBase64) {
      sendSarvamJson(res, 400, { error: 'audioBase64 is required.' });
      return true;
    }
    if (!apiKey) {
      sendSarvamJson(res, 400, { error: 'SARVAM_API_KEY is required for speech-to-text.' });
      return true;
    }
    try {
      const result = await speechToText({
        apiKey,
        apiBase,
        fetchImpl,
        audioBase64: body.audioBase64,
        mimeType: body.mimeType || 'audio/webm',
        filename: body.filename || 'recording.webm',
        model: body.model || SARVAM_MODELS.stt,
        mode: body.mode || 'transcribe',
        languageCode: body.languageCode || 'unknown',
        keyterms: body.keyterms,
      });
      sendSarvamJson(res, 200, { provider: 'sarvam', ...result });
    } catch (err) {
      sendSarvamJson(res, 502, { error: err.message });
    }
    return true;
  }

  if (pathname === '/api/sarvam/translate' && method === 'POST') {
    const body = await readJsonPayload(req);
    const input = String(body.input || '').trim();
    if (!input) {
      sendSarvamJson(res, 400, { error: 'input is required.' });
      return true;
    }
    if (!apiKey) {
      sendSarvamJson(res, 200, {
        provider: 'offline-fallback',
        translatedText: input,
        detectedLanguage: null,
        transliteratedText: '',
        note: 'SARVAM_API_KEY not configured.',
      });
      return true;
    }
    try {
      let detectedLanguage = null;
      if (!body.sourceLanguageCode || body.sourceLanguageCode === 'auto') {
        try {
          detectedLanguage = await identifyLanguage({ apiKey, apiBase, fetchImpl, input });
        } catch {
          detectedLanguage = null;
        }
      }
      const targetLanguageCode = body.targetLanguageCode || 'hi-IN';
      const sourceLanguageCode = body.sourceLanguageCode || 'auto';
      const model = body.model || SARVAM_MODELS.translate;
      const tr = await translateText({
        apiKey,
        apiBase,
        fetchImpl,
        input,
        sourceLanguageCode,
        targetLanguageCode,
        model,
        mode: body.mode || 'modern-colloquial',
      });
      let transliteratedText = '';
      if (body.alsoTransliterate !== false && tr.translatedText && targetLanguageCode !== 'en-IN') {
        try {
          const tl = await transliterateText({
            apiKey,
            apiBase,
            fetchImpl,
            input: tr.translatedText,
            sourceLanguageCode: targetLanguageCode,
            targetLanguageCode: 'en-IN',
          });
          transliteratedText = tl.transliteratedText;
        } catch {
          transliteratedText = '';
        }
      }
      sendSarvamJson(res, 200, {
        provider: 'sarvam',
        ...tr,
        detectedLanguage,
        transliteratedText,
      });
    } catch (err) {
      sendSarvamJson(res, 502, { error: err.message });
    }
    return true;
  }

  if (pathname === '/api/sarvam/decide' && method === 'POST') {
    const body = await readJsonPayload(req);
    if (!body.state || !body.questions) {
      sendSarvamJson(res, 400, { error: 'state and questions are required.' });
      return true;
    }
    if (!apiKey) {
      sendSarvamJson(res, 400, { error: 'SARVAM_API_KEY is required for Sarvam Prism.' });
      return true;
    }
    try {
      const result = await decide({
        apiKey,
        apiBase,
        fetchImpl,
        model: body.model || SARVAM_MODELS.decisions,
        state: body.state,
        questions: body.questions,
      });
      sendSarvamJson(res, 200, { provider: 'sarvam', ...result });
    } catch (err) {
      sendSarvamJson(res, 502, { error: err.message });
    }
    return true;
  }

  if (pathname === '/api/sarvam/copilot' && method === 'POST') {
    const body = await readJsonPayload(req);
    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      sendSarvamJson(res, 400, { error: 'prompt is required.' });
      return true;
    }
    if (!apiKey) {
      sendSarvamJson(res, 200, {
        provider: 'offline-fallback',
        reply: `[Offline mode in ${appName}] Set SARVAM_API_KEY to chat with sarvam-105b-conversations.`,
        model: 'offline',
      });
      return true;
    }
    try {
      const contextStr = body.context ? `\nApp context snapshot: ${JSON.stringify(body.context).slice(0, 3500)}` : '';
      const history = Array.isArray(body.history)
        ? body.history
            .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && m.content)
            .slice(-6)
            .map((m) => ({ role: m.role, content: String(m.content).slice(0, 1500) }))
        : [];

      const model = body.reasoning ? SARVAM_MODELS.chat : SARVAM_MODELS.conversations;
      const chat = await chatCompletion({
        apiKey,
        apiBase,
        fetchImpl,
        model,
        reasoningEffort: body.reasoning ? 'low' : undefined,
        temperature: 0.4,
        maxTokens: body.reasoning ? 2000 : 700,
        messages: [
          {
            role: 'system',
            content: `You are ${appName}'s Sarvam AI Copilot (${appRole}). Be concise, practical, culturally fluent in English & Indian contexts, and actionable.${contextStr}`,
          },
          ...history,
          { role: 'user', content: prompt },
        ],
      });

      let reply = chat.content;
      let translatedReply = null;
      if (body.targetLanguage && body.targetLanguage !== 'en-IN') {
        try {
          const tr = await translateText({
            apiKey,
            apiBase,
            fetchImpl,
            input: reply,
            sourceLanguageCode: 'en-IN',
            targetLanguageCode: body.targetLanguage,
            model: SARVAM_MODELS.colloquialTranslate,
            mode: 'modern-colloquial',
          });
          translatedReply = tr.translatedText || null;
        } catch {
          translatedReply = null;
        }
      }

      let audioBase64 = null;
      if (body.speak) {
        try {
          const tts = await textToSpeech({
            apiKey,
            apiBase,
            fetchImpl,
            text: (translatedReply || reply).slice(0, 1200),
            languageCode: body.targetLanguage || 'en-IN',
            speaker: body.speaker || 'simran_en_customer',
          });
          audioBase64 = tts.audioBase64;
        } catch {
          audioBase64 = null;
        }
      }

      sendSarvamJson(res, 200, {
        provider: 'sarvam',
        model: chat.model,
        reply,
        translatedReply,
        audioBase64,
        usage: chat.usage,
      });
    } catch (err) {
      sendSarvamJson(res, 502, { error: err.message });
    }
    return true;
  }

  sendSarvamJson(res, 404, { error: 'Sarvam API route not found.' });
  return true;
}

module.exports = {
  SARVAM_MODELS,
  SUPPORTED_LANGUAGES,
  DEFAULT_SPEAKERS,
  loadDotEnv,
  parseJsonFromLLM,
  chatCompletion,
  decide,
  textToSpeech,
  speechToText,
  translateText,
  identifyLanguage,
  transliterateText,
  handleSarvamRoutes,
};
