(() => {
  if (window.__SARVAM_WIDGET_LOADED__) return;
  window.__SARVAM_WIDGET_LOADED__ = true;

  const PRISM_PRESETS = {
    PagePulse: {
      label: 'Recall & Reading Difficulty Analyzer',
      placeholder: 'Paste a book passage or note to evaluate retention difficulty and recall priority...',
      defaultState: 'Spaced repetition relies on desirable difficulty: retrieving a memory just before forgetting strengthens neural pathways far more than passive rereading.',
      questions: {
        high_retention_value: { type: 'noul', instructions: 'Is this passage high-leverage conceptual knowledge worth turning into spaced-repetition flashcards?' },
        difficulty: {
          type: 'choice',
          instructions: 'Estimate cognitive difficulty for active recall',
          criteria: { Foundational: 'Simple intuitive idea', Intermediate: 'Requires synthesis of 2+ concepts', Dense: 'Technical or nuanced multi-step logic' },
        },
        clarity_score: { type: 'score', instructions: 'Rate clarity of this passage from 1 to 5', criteria: ['1 - Very murky', '2 - Abstract', '3 - Clear', '4 - Crisp', '5 - Crystal clear'] },
      },
    },
    RepForge: {
      label: 'Training Readiness & Overload Risk',
      placeholder: 'Describe today’s sleep, soreness, and planned workout...',
      defaultState: 'Slept 6 hours, slight lower-back tightness, planned heavy deadlifts 5x5 after 3 consecutive training days.',
      questions: {
        push_heavy: { type: 'noul', instructions: 'Should the athlete push for a heavy PR today rather than moderating intensity?' },
        recommendation: {
          type: 'choice',
          instructions: 'Choose optimal training prescription',
          criteria: { 'Push PR': 'High readiness, go heavy', 'Controlled Volume': 'Stick to planned RIR 2-3', 'Active Recovery': 'Mobility, zone 2, or deload' },
        },
        fatigue_risk: { type: 'score', instructions: 'Rate fatigue/injury risk from 1 (low) to 5 (high)', criteria: ['1 - Fresh', '2 - Mild', '3 - Moderate', '4 - Elevated', '5 - High risk'] },
      },
    },
    RupeeWise: {
      label: 'Impulse Spend & 50/30/20 Classifier',
      placeholder: 'Describe a purchase or subscription (e.g., ₹450 cafe coffee, ₹1,999 annual tool)...',
      defaultState: 'Ordering ₹680 late-night gourmet biryani and dessert on delivery app after already eating dinner at home.',
      questions: {
        impulse_risk: { type: 'noul', instructions: 'Is this likely an impulse discretionary expense rather than a planned need?' },
        bucket: {
          type: 'choice',
          instructions: 'Classify into 50/30/20 budget bucket',
          criteria: { Needs: 'Essential housing, groceries, utilities, health', Wants: 'Discretionary dining, shopping, upgrades', Savings: 'Investments, emergency fund, debt payoff' },
        },
        regret_likelihood: { type: 'score', instructions: 'Rate 48-hour buyer regret likelihood 1 to 5', criteria: ['1 - Essential', '2 - Low', '3 - Moderate', '4 - Likely', '5 - Almost certain'] },
      },
    },
    SkillSprint: {
      label: 'Learner Mastery & Hint Calibrator',
      placeholder: 'Paste your practice answer or explanation to evaluate mastery...',
      defaultState: 'In Python, list comprehensions build a new list eagerly in memory, whereas generator expressions yield items lazily one by one.',
      questions: {
        conceptual_mastery: { type: 'noul', instructions: 'Does this explanation demonstrate accurate understanding of the core concept?' },
        next_step: {
          type: 'choice',
          instructions: 'Recommended next pedagogical move',
          criteria: { 'Advance Lesson': 'Ready for next concept', 'Applied Drill': 'Needs hands-on coding/speaking drill', 'Socratic Hint': 'Gently correct a misconception' },
        },
        depth_score: { type: 'score', instructions: 'Rate explanation depth 1 to 5', criteria: ['1 - Guess', '2 - Partial', '3 - Solid', '4 - Strong', '5 - Teach-level'] },
      },
    },
    TaskPilot: {
      label: 'Procrastination Friction & Triage',
      placeholder: 'Describe a task you are avoiding...',
      defaultState: 'Need to call bank customer care to dispute a duplicate ₹1,200 credit card fee and email supporting receipt.',
      questions: {
        high_friction: { type: 'noul', instructions: 'Does this task carry high emotional/admin friction requiring 2-minute micro-steps?' },
        best_mode: {
          type: 'choice',
          instructions: 'Best first unblock strategy',
          criteria: { 'Script First': 'Draft phone/email words before starting', '2-Min Setup': 'Open portal & gather IDs only', 'Quick Win': 'Execute directly in under 5 min' },
        },
        avoidance_score: { type: 'score', instructions: 'Rate procrastination drag 1 to 5', criteria: ['1 - Easy', '2 - Mild', '3 - Medium', '4 - Dreaded', '5 - Paralyzing'] },
      },
    },
    KinRing: {
      label: 'Warmth & Outreach Urgency Scorer',
      placeholder: 'Paste contact notes or a drafted check-in message...',
      defaultState: 'Haven’t called Amma in 18 days; her knee physiotherapy checkup was last Friday and Diwali travel dates are coming up.',
      questions: {
        call_today: { type: 'noul', instructions: 'Should this person be prioritized for a voice call today?' },
        best_channel: {
          type: 'choice',
          instructions: 'Most meaningful outreach channel',
          criteria: { 'Voice Call': 'Warm personal catch-up', 'Voice Note': 'Short affectionate audio message', 'Text Starter': 'Gentle check-in text first' },
        },
        warmth_score: { type: 'score', instructions: 'Rate priority urgency 1 to 5', criteria: ['1 - Routine', '2 - Soon', '3 - Due', '4 - Important', '5 - Call today'] },
      },
    },
    'ShipLog Studio': {
      label: 'Hook Virality & Clarity Scorer',
      placeholder: 'Paste a draft tweet, LinkedIn hook, or demo pitch...',
      defaultState: 'I wired 6 Sarvam AI models—105B reasoning, Prism decisions, Saaras voice input, and Bulbul TTS—into 9 hackathon apps in one night. Here is the architecture.',
      questions: {
        scroll_stopper: { type: 'noul', instructions: 'Does the opening hook create immediate curiosity with concrete proof?' },
        best_platform: {
          type: 'choice',
          instructions: 'Where will this draft perform strongest?',
          criteria: { 'X Thread': 'Punchy builder hook + rapid proof', 'LinkedIn': 'Reflective engineering breakdown', 'Demo Video': 'Visual walkthrough voiceover' },
        },
        virality_score: { type: 'score', instructions: 'Rate hook engagement strength 1 to 5', criteria: ['1 - Generic', '2 - Mild', '3 - Decent', '4 - Sharp', '5 - Viral hook'] },
      },
    },
    VaaniBridge: {
      label: 'Civic Urgency & Action Classifier',
      placeholder: 'Paste a municipal, bank, medical, or rental notice...',
      defaultState: 'FINAL NOTICE: Property tax arrears of Rs. 8,200 due within 7 days or 18% penalty and attachment proceedings will begin.',
      questions: {
        urgent_deadline: { type: 'noul', instructions: 'Does this notice carry an urgent financial, legal, or service-disruption deadline?' },
        domain: {
          type: 'choice',
          instructions: 'Classify civic notice domain',
          criteria: { 'Municipal / Tax': 'Water, property, civic dues', 'Banking / KYC': 'Account freeze, loan, fee', 'Rental / Legal': 'Lease, eviction, legal notice', 'Medical / Insurance': 'Discharge, claim, billing' },
        },
        urgency_level: { type: 'score', instructions: 'Rate citizen urgency 1 to 5', criteria: ['1 - Informational', '2 - Low', '3 - Action soon', '4 - High', '5 - Immediate'] },
      },
    },
    'Sarvam BetaLab': {
      label: 'Prompt Edge-Case & SLA Risk',
      placeholder: 'Paste a test prompt or model output to evaluate risk...',
      defaultState: 'User asks in Hinglish: "Mera UPI payment fail ho gaya par ₹2500 kat gaye, strictly JSON me steps do."',
      questions: {
        code_mixed: { type: 'noul', instructions: 'Is this prompt code-mixed (e.g. Hinglish) or culturally Indian-specific?' },
        eval_focus: {
          type: 'choice',
          instructions: 'Primary beta evaluation axis',
          criteria: { 'JSON Schema': 'Strict structured formatting', 'Indic Script': 'Script/language fidelity', 'Safety Guardrail': 'Injection or refusal accuracy', 'Latency SLA': 'Fast response time budget' },
        },
        risk_score: { type: 'score', instructions: 'Rate regression risk 1 to 5', criteria: ['1 - Trivial', '2 - Low', '3 - Moderate', '4 - Tricky', '5 - High edge-case'] },
      },
    },
  };

  let appName = 'Sarvam App';
  let capabilities = null;
  let chatHistory = [];
  let mediaRecorder = null;
  let audioChunks = [];
  let recTimer = null;
  let recSeconds = 0;

  const host = document.createElement('div');
  host.id = 'sarvam-ai-suite-root';
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      :host { all: initial; font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
      * { box-sizing: border-box; }
      .fab {
        position: fixed; right: 20px; bottom: 20px; z-index: 99999;
        display: inline-flex; align-items: center; gap: 10px;
        padding: 11px 16px; border-radius: 999px; cursor: pointer;
        border: 1px solid rgba(251, 146, 60, 0.45);
        background: linear-gradient(135deg, #111827 0%, #1f2937 100%);
        color: #f9fafb; font-size: 13px; font-weight: 600;
        box-shadow: 0 12px 32px rgba(0,0,0,0.42);
        transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      .fab:hover { transform: translateY(-2px); box-shadow: 0 16px 36px rgba(249,115,22,0.28); }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 8px #22c55e; }
      .dot.off { background: #f59e0b; box-shadow: 0 0 8px #f59e0b; }
      .drawer {
        position: fixed; right: 20px; bottom: 74px; z-index: 99999;
        width: min(440px, calc(100vw - 28px)); max-height: min(640px, calc(100vh - 104px));
        display: none; flex-direction: column; overflow: hidden;
        border-radius: 16px; border: 1px solid rgba(255,255,255,0.12);
        background: #0f172a; color: #e2e8f0;
        box-shadow: 0 24px 64px rgba(0,0,0,0.6);
      }
      .drawer.open { display: flex; }
      .hdr {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.08);
        background: linear-gradient(90deg, rgba(249,115,22,0.16), rgba(56,189,248,0.10));
      }
      .hdr-title { font-size: 14px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 8px; }
      .hdr-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
      .close-btn {
        background: transparent; border: none; color: #94a3b8; cursor: pointer;
        font-size: 18px; line-height: 1; padding: 4px 8px; border-radius: 8px;
      }
      .close-btn:hover { background: rgba(255,255,255,0.08); color: #fff; }
      .tabs {
        display: flex; gap: 4px; padding: 8px 10px;
        border-bottom: 1px solid rgba(255,255,255,0.08); background: #0b1220;
        overflow-x: auto;
      }
      .tab {
        border: 1px solid transparent; background: transparent; color: #94a3b8;
        font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 8px;
        cursor: pointer; white-space: nowrap;
      }
      .tab.active { background: rgba(249,115,22,0.18); color: #fdba74; border-color: rgba(249,115,22,0.35); }
      .body { padding: 12px 14px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 10px; }
      .panel { display: none; flex-direction: column; gap: 10px; }
      .panel.active { display: flex; }
      label { font-size: 11px; font-weight: 600; color: #94a3b8; display: block; margin-bottom: 4px; }
      textarea, input, select {
        width: 100%; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14);
        background: #1e293b; color: #f8fafc; padding: 8px 10px; font-size: 12.5px; font-family: inherit;
      }
      textarea { min-height: 74px; resize: vertical; }
      .row { display: flex; gap: 8px; align-items: center; }
      .row > * { flex: 1; }
      .btn {
        border: none; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 600;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        background: linear-gradient(135deg, #f97316, #ea580c); color: #fff;
      }
      .btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .btn-sec { background: #1e293b; color: #e2e8f0; border: 1px solid rgba(255,255,255,0.14); }
      .btn-sec:hover { background: #334155; }
      .btn-rec { background: #dc2626; }
      .chat-box {
        background: #0b1220; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;
        padding: 10px; min-height: 180px; max-height: 250px; overflow-y: auto;
        display: flex; flex-direction: column; gap: 8px;
      }
      .msg { padding: 8px 10px; border-radius: 10px; font-size: 12.5px; line-height: 1.45; white-space: pre-wrap; }
      .msg.user { background: rgba(56,189,248,0.15); align-self: flex-end; max-width: 88%; }
      .msg.bot { background: rgba(255,255,255,0.06); align-self: flex-start; max-width: 94%; }
      .msg-actions { display: flex; gap: 6px; margin-top: 6px; }
      .chip {
        font-size: 11px; padding: 3px 8px; border-radius: 999px;
        background: rgba(255,255,255,0.08); color: #cbd5e1; border: none; cursor: pointer;
      }
      .chip:hover { background: rgba(249,115,22,0.25); color: #fff; }
      .card {
        background: #1e293b; border: 1px solid rgba(255,255,255,0.09); border-radius: 10px;
        padding: 10px; font-size: 12.5px; line-height: 1.45;
      }
      .prob-row { margin-top: 6px; }
      .prob-head { display: flex; justify-content: space-between; font-size: 11.5px; margin-bottom: 3px; }
      .bar-bg { height: 7px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; }
      .bar-fill { height: 100%; background: linear-gradient(90deg, #f97316, #38bdf8); border-radius: 999px; }
      .model-pill {
        display: flex; justify-content: space-between; align-items: center;
        padding: 7px 10px; border-radius: 8px; background: #1e293b; font-size: 12px;
      }
      .tag { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; background: rgba(34,197,94,0.16); color: #86efac; }
      audio { width: 100%; height: 34px; margin-top: 6px; }
      .status { font-size: 11.5px; color: #94a3b8; }
    </style>

    <button class="fab" id="fabBtn" type="button">
      <span class="dot" id="fabDot"></span>
      <span>Sarvam AI Studio</span>
    </button>

    <section class="drawer" id="drawer" aria-label="Sarvam AI Full Suite">
      <header class="hdr">
        <div>
          <div class="hdr-title">Sarvam AI Studio <span id="hdrApp" style="font-weight:500;color:#fdba74;font-size:12px;"></span></div>
          <div class="hdr-sub" id="hdrSub">105B • Prism • Saaras v4 • Bulbul v4 • Translate</div>
        </div>
        <button class="close-btn" id="closeBtn" type="button" aria-label="Close">×</button>
      </header>

      <div class="tabs">
        <button class="tab active" data-tab="copilot">Copilot</button>
        <button class="tab" data-tab="voice">Voice (STT/TTS)</button>
        <button class="tab" data-tab="translate">Translate</button>
        <button class="tab" data-tab="prism">Prism Decisions</button>
        <button class="tab" data-tab="models">Models</button>
      </div>

      <div class="body">
        <div class="panel active" data-panel="copilot">
          <div class="chat-box" id="chatBox">
            <div class="msg bot">Ask me anything about your live workspace—powered by <strong>sarvam-105b-conversations</strong> + <strong>sarvam-105b</strong> reasoning.</div>
          </div>
          <div class="row">
            <label style="flex:1;margin:0;"><input id="copilotReasoning" type="checkbox" style="width:auto;margin-right:5px;">Deep 105B Reasoning</label>
            <label style="flex:1;margin:0;"><input id="copilotSpeak" type="checkbox" style="width:auto;margin-right:5px;">Auto Speak (Bulbul)</label>
          </div>
          <textarea id="copilotInput" placeholder="Ask Sarvam Copilot (understands English, Hindi, Hinglish, regional languages)..."></textarea>
          <div class="row">
            <button class="btn" id="copilotSend" type="button">Send to Copilot</button>
            <button class="btn btn-sec" id="copilotMicBtn" type="button">🎙 Voice Ask</button>
          </div>
          <audio id="copilotAudio" controls style="display:none;"></audio>
        </div>

        <div class="panel" data-panel="voice">
          <div class="card">
            <strong>Speech-to-Text (Saaras v4)</strong>
            <div class="status" id="sttStatus" style="margin:4px 0 8px;">Record English, Hindi, or Hinglish and transcribe instantly.</div>
            <div class="row" style="margin-bottom:8px;">
              <select id="sttMode">
                <option value="transcribe">Transcribe (Auto Language)</option>
                <option value="codemix">Code-Mix (Hinglish / Mixed)</option>
                <option value="translate">Speech → English Translate</option>
              </select>
              <button class="btn" id="recBtn" type="button">🎙 Start Recording</button>
            </div>
            <textarea id="sttOutput" placeholder="Transcript will appear here..."></textarea>
            <div class="row" style="margin-top:6px;">
              <button class="btn btn-sec" id="sttToCopilot" type="button">Ask Copilot This</button>
              <button class="btn btn-sec" id="sttCopy" type="button">Copy Text</button>
            </div>
          </div>

          <div class="card">
            <strong>Text-to-Speech (Bulbul v4 Flash)</strong>
            <div class="row" style="margin:6px 0;">
              <select id="ttsLang"></select>
              <select id="ttsSpeaker"></select>
            </div>
            <textarea id="ttsInput" placeholder="Type text in English or any Indian language to hear Bulbul v4 Flash..."></textarea>
            <button class="btn" id="ttsSpeakBtn" type="button" style="margin-top:6px;width:100%;">🔊 Generate &amp; Play Voice</button>
            <audio id="ttsAudio" controls style="display:none;"></audio>
          </div>
        </div>

        <div class="panel" data-panel="translate">
          <div class="row">
            <div>
              <label>Target Language</label>
              <select id="trTargetLang"></select>
            </div>
            <div>
              <label>Translation Engine</label>
              <select id="trModel">
                <option value="sarvam-translate:v1">Sarvam Translate v1 (22 Langs)</option>
                <option value="mayura:v1">Mayura v1 (Colloquial / Hinglish)</option>
              </select>
            </div>
          </div>
          <textarea id="trInput" placeholder="Enter text to auto-detect language, translate, and transliterate..."></textarea>
          <div class="row">
            <button class="btn" id="trRunBtn" type="button">Translate + Transliterate</button>
            <button class="btn btn-sec" id="trSpeakBtn" type="button">🔊 Speak Translation</button>
          </div>
          <div class="card" id="trResult" style="display:none;"></div>
          <audio id="trAudio" controls style="display:none;"></audio>
        </div>

        <div class="panel" data-panel="prism">
          <div class="status" id="prismLabel">Calibrated Probability Analyzer (sarvam-prism)</div>
          <textarea id="prismInput"></textarea>
          <button class="btn" id="prismRunBtn" type="button">Run Sarvam Prism Evaluation</button>
          <div class="card" id="prismResult" style="display:none;"></div>
        </div>

        <div class="panel" data-panel="models">
          <div class="status" id="modelsStatus">Checking live Sarvam AI status...</div>
          <div id="modelsList" style="display:flex;flex-direction:column;gap:6px;"></div>
        </div>
      </div>
    </section>
  `;

  document.body.appendChild(host);

  const $ = (id) => shadow.getElementById(id);
  const drawer = $('drawer');
  const fabBtn = $('fabBtn');

  fabBtn.addEventListener('click', () => {
    drawer.classList.toggle('open');
  });
  $('closeBtn').addEventListener('click', () => drawer.classList.remove('open'));

  shadow.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      shadow.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      shadow.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === target));
    });
  });

  async function apiJson(url, body) {
    const res = await fetch(url, body ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    } : undefined);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function getAppContextSnapshot() {
    for (const ep of ['/api/state', '/api/dashboard', '/api/overview', '/api/logs', '/api/history']) {
      try {
        const res = await fetch(ep);
        if (res.ok) return await res.json();
      } catch {
        // try next
      }
    }
    return null;
  }

  function playBase64Audio(audioEl, b64) {
    if (!b64) return;
    audioEl.src = `data:audio/wav;base64,${b64}`;
    audioEl.style.display = 'block';
    audioEl.play().catch(() => {});
  }

  function getPreset() {
    return PRISM_PRESETS[appName] || PRISM_PRESETS.PagePulse;
  }

  async function init() {
    try {
      capabilities = await apiJson('/api/sarvam/capabilities');
      appName = capabilities.appName || appName;
      $('hdrApp').textContent = `• ${appName}`;
      $('fabDot').classList.toggle('off', !capabilities.configured);
      $('modelsStatus').textContent = capabilities.configured
        ? 'LIVE SARVAM_API_KEY active across all endpoints'
        : 'Offline fallback mode (configure SARVAM_API_KEY in .env for live API calls)';

      const langs = capabilities.languages || [];
      for (const sel of [$('ttsLang'), $('trTargetLang')]) {
        sel.innerHTML = langs.map((l) => `<option value="${l.code}">${l.name} (${l.code})</option>`).join('');
      }
      $('trTargetLang').value = 'hi-IN';
      $('ttsLang').value = 'en-IN';

      const speakers = capabilities.speakers || [];
      $('ttsSpeaker').innerHTML = speakers.map((s) => `<option value="${s.id}">${s.label}</option>`).join('');

      const preset = getPreset();
      $('prismLabel').textContent = `${preset.label} (sarvam-prism)`;
      $('prismInput').placeholder = preset.placeholder;
      $('prismInput').value = preset.defaultState;

      const models = capabilities.models || {};
      $('modelsList').innerHTML = Object.entries(models)
        .map(([role, id]) => `<div class="model-pill"><span><strong>${role}</strong>: <code>${id}</code></span><span class="tag">${capabilities.configured ? 'Live' : 'Standby'}</span></div>`)
        .join('');
    } catch {
      $('modelsStatus').textContent = 'Could not load Sarvam capabilities.';
    }
  }

  function appendChatMsg(role, text) {
    const div = document.createElement('div');
    div.className = `msg ${role}`;
    div.textContent = text;
    if (role === 'bot') {
      const actions = document.createElement('div');
      actions.className = 'msg-actions';
      const speakBtn = document.createElement('button');
      speakBtn.className = 'chip';
      speakBtn.textContent = '🔊 Speak';
      speakBtn.onclick = async () => {
        speakBtn.textContent = '⏳...';
        try {
          const r = await apiJson('/api/sarvam/tts', { text, languageCode: $('ttsLang').value || 'en-IN', speaker: $('ttsSpeaker').value || 'simran_en_customer' });
          if (r.audioBase64) playBase64Audio($('copilotAudio'), r.audioBase64);
        } finally {
          speakBtn.textContent = '🔊 Speak';
        }
      };
      const trBtn = document.createElement('button');
      trBtn.className = 'chip';
      trBtn.textContent = '🌐 Hindi';
      trBtn.onclick = async () => {
        trBtn.textContent = '⏳...';
        try {
          const r = await apiJson('/api/sarvam/translate', { input: text, targetLanguageCode: 'hi-IN', model: 'mayura:v1' });
          if (r.translatedText) appendChatMsg('bot', `[Hindi] ${r.translatedText}`);
        } finally {
          trBtn.textContent = '🌐 Hindi';
        }
      };
      actions.append(speakBtn, trBtn);
      div.appendChild(actions);
    }
    const box = $('chatBox');
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function sendCopilot() {
    const prompt = $('copilotInput').value.trim();
    if (!prompt) return;
    $('copilotInput').value = '';
    appendChatMsg('user', prompt);
    $('copilotSend').disabled = true;
    try {
      const context = await getAppContextSnapshot();
      const res = await apiJson('/api/sarvam/copilot', {
        prompt,
        history: chatHistory,
        context,
        reasoning: $('copilotReasoning').checked,
        speak: $('copilotSpeak').checked,
        speaker: $('ttsSpeaker').value || 'simran_en_customer',
      });
      chatHistory.push({ role: 'user', content: prompt }, { role: 'assistant', content: res.reply });
      appendChatMsg('bot', res.reply);
      if (res.audioBase64) playBase64Audio($('copilotAudio'), res.audioBase64);
    } catch (err) {
      appendChatMsg('bot', `Error: ${err.message}`);
    } finally {
      $('copilotSend').disabled = false;
    }
  }

  $('copilotSend').addEventListener('click', sendCopilot);
  $('copilotInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendCopilot();
    }
  });

  async function toggleRecording(onTranscript) {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('sttStatus').textContent = 'Microphone API unavailable in this browser context.';
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      recSeconds = 0;
      $('recBtn').classList.add('btn-rec');
      $('recBtn').textContent = '⏹ Stop (0s)';
      $('copilotMicBtn').textContent = '⏹ Stop Mic';
      recTimer = setInterval(() => {
        recSeconds += 1;
        $('recBtn').textContent = `⏹ Stop (${recSeconds}s)`;
      }, 1000);

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
      };
      mediaRecorder.onstop = async () => {
        clearInterval(recTimer);
        stream.getTracks().forEach((t) => t.stop());
        $('recBtn').classList.remove('btn-rec');
        $('recBtn').textContent = '🎙 Start Recording';
        $('copilotMicBtn').textContent = '🎙 Voice Ask';
        $('sttStatus').textContent = 'Transcribing with saaras:v4...';
        try {
          const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          const b64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const res = await apiJson('/api/sarvam/stt', {
            audioBase64: b64,
            mimeType: blob.type || 'audio/webm',
            mode: $('sttMode').value || 'transcribe',
          });
          $('sttStatus').textContent = `Detected ${res.languageCode || 'auto'} via ${res.model}`;
          $('sttOutput').value = res.transcript || '';
          if (onTranscript && res.transcript) onTranscript(res.transcript);
        } catch (err) {
          $('sttStatus').textContent = `STT error: ${err.message}`;
        }
      };
      mediaRecorder.start();
    } catch (err) {
      $('sttStatus').textContent = `Mic error: ${err.message}`;
    }
  }

  $('recBtn').addEventListener('click', () => toggleRecording());
  $('copilotMicBtn').addEventListener('click', () => toggleRecording((text) => {
    $('copilotInput').value = text;
    sendCopilot();
  }));
  $('sttToCopilot').addEventListener('click', () => {
    const t = $('sttOutput').value.trim();
    if (!t) return;
    shadow.querySelector('.tab[data-tab="copilot"]').click();
    $('copilotInput').value = t;
    sendCopilot();
  });
  $('sttCopy').addEventListener('click', () => {
    if ($('sttOutput').value) navigator.clipboard?.writeText($('sttOutput').value);
  });

  $('ttsSpeakBtn').addEventListener('click', async () => {
    const text = $('ttsInput').value.trim();
    if (!text) return;
    $('ttsSpeakBtn').disabled = true;
    try {
      const res = await apiJson('/api/sarvam/tts', {
        text,
        languageCode: $('ttsLang').value,
        speaker: $('ttsSpeaker').value,
      });
      if (res.audioBase64) playBase64Audio($('ttsAudio'), res.audioBase64);
    } finally {
      $('ttsSpeakBtn').disabled = false;
    }
  });

  let lastTranslated = '';
  $('trRunBtn').addEventListener('click', async () => {
    const input = $('trInput').value.trim();
    if (!input) return;
    $('trRunBtn').disabled = true;
    const box = $('trResult');
    box.style.display = 'block';
    box.textContent = 'Translating via Sarvam AI...';
    try {
      const res = await apiJson('/api/sarvam/translate', {
        input,
        targetLanguageCode: $('trTargetLang').value,
        model: $('trModel').value,
      });
      lastTranslated = res.translatedText || '';
      box.innerHTML = `
        <div><strong>Detected:</strong> ${res.detectedLanguage?.languageCode || res.sourceLanguageCode || 'auto'}</div>
        <div style="margin-top:6px;"><strong>Translated:</strong><br/>${escapeHtml(lastTranslated)}</div>
        ${res.transliteratedText ? `<div style="margin-top:6px;color:#94a3b8;"><strong>Transliteration:</strong><br/>${escapeHtml(res.transliteratedText)}</div>` : ''}
      `;
    } catch (err) {
      box.textContent = `Error: ${err.message}`;
    } finally {
      $('trRunBtn').disabled = false;
    }
  });

  $('trSpeakBtn').addEventListener('click', async () => {
    const text = lastTranslated || $('trInput').value.trim();
    if (!text) return;
    const res = await apiJson('/api/sarvam/tts', {
      text,
      languageCode: $('trTargetLang').value || 'hi-IN',
      speaker: 'shubh_enhi_ads',
    });
    if (res.audioBase64) playBase64Audio($('trAudio'), res.audioBase64);
  });

  $('prismRunBtn').addEventListener('click', async () => {
    const state = $('prismInput').value.trim();
    if (!state) return;
    const preset = getPreset();
    const box = $('prismResult');
    box.style.display = 'block';
    box.textContent = 'Evaluating calibrated probabilities with sarvam-prism...';
    $('prismRunBtn').disabled = true;
    try {
      const res = await apiJson('/api/sarvam/decide', {
        state,
        questions: preset.questions,
      });
      const answers = res.answers || {};
      box.innerHTML = Object.entries(answers).map(([key, ans]) => {
        if (ans.type === 'noul') {
          const pct = Math.round((ans.noul || 0) * 100);
          return `<div class="prob-row"><div class="prob-head"><span><strong>${key}</strong> (Yes probability)</span><span>${pct}%</span></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
        }
        if (ans.type === 'choice') {
          const pct = Math.round((ans.confidence || 0) * 100);
          return `<div class="prob-row"><div class="prob-head"><span><strong>${key}</strong>: ${escapeHtml(ans.choice)}</span><span>${pct}% conf</span></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
        }
        if (ans.type === 'score') {
          const probs = ans.probabilities || {};
          const top = Object.entries(probs).sort((a, b) => b[1] - a[1])[0] || [ans.score || '', 0];
          const pct = Math.round((top[1] || 0) * 100);
          return `<div class="prob-row"><div class="prob-head"><span><strong>${key}</strong>: ${escapeHtml(String(top[0]))}</span><span>${pct}%</span></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
        }
        return '';
      }).join('');
    } catch (err) {
      box.textContent = `Error: ${err.message}`;
    } finally {
      $('prismRunBtn').disabled = false;
    }
  });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  init();
})();
