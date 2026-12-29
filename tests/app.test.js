'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createServer, SUPPORTED_LANGUAGES } = require('../server');

async function startTestServer(options = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vaanibridge-test-'));
  const dataFile = path.join(tempDir, 'store.json');
  const server = createServer({ dataFile, ...options });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    dataFile,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  };
}

test('serves static assets and blocks path traversal', async () => {
  const ctx = await startTestServer({ apiKey: '' });
  try {
    const htmlRes = await fetch(`${ctx.baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type'), /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /VaaniBridge/);

    const cssRes = await fetch(`${ctx.baseUrl}/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type'), /text\/css/);

    const jsRes = await fetch(`${ctx.baseUrl}/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type'), /application\/javascript/);

    const traversalRes = await fetch(`${ctx.baseUrl}/../package.json`);
    assert.notEqual(traversalRes.status, 200);
  } finally {
    await ctx.close();
  }
});

test('health, languages, and samples endpoints return expected metadata', async () => {
  const ctx = await startTestServer({ apiKey: '' });
  try {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.mode, 'simulation');
    assert.equal(health.supportedLanguages.length, SUPPORTED_LANGUAGES.length);

    const langRes = await fetch(`${ctx.baseUrl}/api/languages`);
    assert.equal(langRes.status, 200);
    const langData = await langRes.json();
    assert.ok(langData.languages.some((l) => l.code === 'hi-IN'));
    assert.ok(langData.languages.some((l) => l.code === 'ta-IN'));

    const samplesRes = await fetch(`${ctx.baseUrl}/api/samples`);
    assert.equal(samplesRes.status, 200);
    const samplesData = await samplesRes.json();
    assert.ok(samplesData.samples.length >= 4);
  } finally {
    await ctx.close();
  }
});

test('simplifies, translates, and persists civic documents in simulation mode across Indian languages', async () => {
  const ctx = await startTestServer({ apiKey: '' });
  try {
    const sampleText =
      'NOTICE OF ARREARS: Assessment No. MC-4092-B has overdue water charges of Rs. 6,450/- due on or before 15 May 2026. Failure to pay incurs a 12% per annum surcharge and disconnection without show-cause notice.';

    const languagesToVerify = ['hi-IN', 'ta-IN', 'te-IN', 'kn-IN', 'mr-IN', 'bn-IN'];
    for (const targetLanguage of languagesToVerify) {
      const res = await fetch(`${ctx.baseUrl}/api/simplify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Water Notice (${targetLanguage})`,
          text: sampleText,
          targetLanguage
        })
      });

      assert.equal(res.status, 201);
      const { document } = await res.json();
      assert.equal(document.mode, 'simulation');
      assert.equal(document.targetLanguage, targetLanguage);
      assert.equal(document.category, 'Municipal Notice');
      assert.equal(document.keyFacts.urgency, 'High');
      assert.ok(document.keyFacts.amounts.some((a) => a.includes('6,450')));
      assert.ok(document.keyFacts.dates.some((d) => d.includes('15 May 2026')));
      assert.ok(document.plainSummary.length > 20);
      assert.ok(document.translatedSummary.length > 15);
      assert.ok(document.speechScript.length > 20);
      assert.ok(document.checklist.length >= 3);
      assert.ok(document.jargon.some((j) => j.term === 'arrears'));
    }

    const historyRes = await fetch(`${ctx.baseUrl}/api/history`);
    assert.equal(historyRes.status, 200);
    const historyData = await historyRes.json();
    assert.equal(historyData.documents.length, languagesToVerify.length);
    assert.equal(fs.existsSync(ctx.dataFile), true);
  } finally {
    await ctx.close();
  }
});

test('validates input and supports checklist toggling and history deletion', async () => {
  const ctx = await startTestServer({ apiKey: '' });
  try {
    const emptyRes = await fetch(`${ctx.baseUrl}/api/simplify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ', targetLanguage: 'hi-IN' })
    });
    assert.equal(emptyRes.status, 400);

    const badLangRes = await fetch(`${ctx.baseUrl}/api/simplify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Valid notice text.', targetLanguage: 'xx-XX' })
    });
    assert.equal(badLangRes.status, 400);

    const createRes = await fetch(`${ctx.baseUrl}/api/simplify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Bank KYC Notice',
        text: 'RBI Re-KYC compliance required on or before 30 May 2026 to avoid debit-freeze.',
        targetLanguage: 'mr-IN'
      })
    });
    assert.equal(createRes.status, 201);
    const { document } = await createRes.json();
    const firstStep = document.checklist[0];
    assert.equal(firstStep.done, false);

    const toggleRes = await fetch(`${ctx.baseUrl}/api/history/${document.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepId: firstStep.id, done: true })
    });
    assert.equal(toggleRes.status, 200);
    const updated = await toggleRes.json();
    assert.equal(updated.document.checklist[0].done, true);

    const delRes = await fetch(`${ctx.baseUrl}/api/history/${document.id}`, {
      method: 'DELETE'
    });
    assert.equal(delRes.status, 200);

    const historyRes = await fetch(`${ctx.baseUrl}/api/history`);
    const historyData = await historyRes.json();
    assert.equal(historyData.documents.length, 0);
  } finally {
    await ctx.close();
  }
});

test('integrates Sarvam-M, Mayura Translate, and Bulbul TTS when SARVAM_API_KEY is configured', async () => {
  const recordedCalls = [];
  const mockFetch = async (url, init) => {
    recordedCalls.push({ url, init });
    if (url === 'https://api.sarvam.ai/v1/chat/completions') {
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: 'Simplified Bank Re-KYC Alert',
                  category: 'Banking / KYC',
                  plainSummary: 'Update your KYC by 30 May 2026 so your bank account is not frozen.',
                  urgency: 'High',
                  amounts: [],
                  dates: ['30 May 2026'],
                  references: ['Account 4819'],
                  jargon: [{ term: 'debit-freeze', plain: 'Temporary block on withdrawals.' }],
                  checklist: ['Submit Aadhaar via Video KYC.', 'Verify confirmation SMS.']
                })
              }
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === 'https://api.sarvam.ai/translate') {
      const payload = JSON.parse(init.body);
      return new Response(
        JSON.stringify({
          translated_text: `[TA] ${payload.input}`
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === 'https://api.sarvam.ai/text-to-speech') {
      return new Response(
        JSON.stringify({
          audios: ['UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=']
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    throw new Error(`Unexpected URL: ${url}`);
  };

  const ctx = await startTestServer({
    apiKey: 'test-sarvam-key-123',
    fetchImpl: mockFetch
  });

  try {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    const health = await healthRes.json();
    assert.equal(health.mode, 'live');

    const res = await fetch(`${ctx.baseUrl}/api/simplify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Complete KYC for account 4819 before 30 May 2026 to avoid debit-freeze.',
        targetLanguage: 'ta-IN'
      })
    });

    assert.equal(res.status, 201);
    const { document } = await res.json();
    assert.equal(document.mode, 'live');
    assert.deepEqual(document.sarvamProductsUsed, ['Sarvam-M', 'Mayura Translate', 'Bulbul TTS']);
    assert.match(document.translatedSummary, /^\[TA\]/);
    assert.ok(document.audioBase64);
    assert.equal(document.audioMimeType, 'audio/wav');

    assert.ok(recordedCalls.some((c) => c.url === 'https://api.sarvam.ai/v1/chat/completions'));
    assert.ok(recordedCalls.some((c) => c.url === 'https://api.sarvam.ai/translate'));
    assert.ok(recordedCalls.some((c) => c.url === 'https://api.sarvam.ai/text-to-speech'));
    for (const call of recordedCalls) {
      assert.equal(call.init.headers['api-subscription-key'], 'test-sarvam-key-123');
    }

    const askRes = await fetch(`${ctx.baseUrl}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'What happens if I miss the deadline?',
        documentText: 'Complete KYC for account 4819 before 30 May 2026 to avoid debit-freeze.',
        targetLanguage: 'ta-IN'
      })
    });
    assert.equal(askRes.status, 200);
    const askBody = await askRes.json();
    assert.ok(askBody.answer);
  } finally {
    await ctx.close();
  }
});
