'use strict';

(function () {
  const state = {
    samples: [],
    languages: [],
    history: [],
    currentDoc: null
  };

  const els = {
    modeBadge: document.getElementById('modeBadge'),
    sampleButtons: document.getElementById('sampleButtons'),
    simplifyForm: document.getElementById('simplifyForm'),
    docTitle: document.getElementById('docTitle'),
    targetLanguage: document.getElementById('targetLanguage'),
    docText: document.getElementById('docText'),
    charCount: document.getElementById('charCount'),
    clearBtn: document.getElementById('clearBtn'),
    submitBtn: document.getElementById('submitBtn'),
    historyCount: document.getElementById('historyCount'),
    historyList: document.getElementById('historyList'),
    emptyState: document.getElementById('emptyState'),
    resultView: document.getElementById('resultView'),
    resCategory: document.getElementById('resCategory'),
    resUrgency: document.getElementById('resUrgency'),
    resLang: document.getElementById('resLang'),
    resTitle: document.getElementById('resTitle'),
    sarvamBadges: document.getElementById('sarvamBadges'),
    keyFactsStrip: document.getElementById('keyFactsStrip'),
    resPlainSummary: document.getElementById('resPlainSummary'),
    translatedHeading: document.getElementById('translatedHeading'),
    resTranslatedSummary: document.getElementById('resTranslatedSummary'),
    checklistProgress: document.getElementById('checklistProgress'),
    resChecklist: document.getElementById('resChecklist'),
    resJargon: document.getElementById('resJargon'),
    audioPlayer: document.getElementById('audioPlayer'),
    speechFallbackBar: document.getElementById('speechFallbackBar'),
    speakBtn: document.getElementById('speakBtn'),
    stopSpeakBtn: document.getElementById('stopSpeakBtn'),
    speechStatus: document.getElementById('speechStatus'),
    resSpeechScript: document.getElementById('resSpeechScript'),
    toast: document.getElementById('toast')
  };

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2600);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function updateCharCount() {
    els.charCount.textContent = `${els.docText.value.length} characters`;
  }

  function renderLanguages() {
    els.targetLanguage.innerHTML = '';
    state.languages.forEach((lang) => {
      const opt = document.createElement('option');
      opt.value = lang.code;
      opt.textContent = `${lang.name} (${lang.nativeName})`;
      els.targetLanguage.appendChild(opt);
    });
  }

  function renderSamples() {
    els.sampleButtons.innerHTML = '';
    state.samples.forEach((sample) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sample-btn';
      btn.textContent = sample.category;
      btn.title = sample.title;
      btn.addEventListener('click', () => {
        els.docTitle.value = sample.title;
        els.docText.value = sample.text;
        updateCharCount();
        showToast(`Loaded sample: ${sample.title}`);
      });
      els.sampleButtons.appendChild(btn);
    });
  }

  function renderHistory() {
    els.historyCount.textContent = String(state.history.length);
    els.historyList.innerHTML = '';

    if (state.history.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty-note';
      p.textContent = 'Simplified documents will be saved here for quick recall.';
      els.historyList.appendChild(p);
      return;
    }

    state.history.forEach((doc) => {
      const item = document.createElement('div');
      item.className = 'history-item';

      const main = document.createElement('div');
      main.className = 'history-item-main';
      main.addEventListener('click', () => renderDocument(doc));

      const title = document.createElement('div');
      title.className = 'history-item-title';
      title.textContent = doc.title;

      const meta = document.createElement('div');
      meta.className = 'history-item-meta';
      const doneCount = (doc.checklist || []).filter((c) => c.done).length;
      const totalCount = (doc.checklist || []).length;
      meta.textContent = `${doc.targetLanguageNative || doc.targetLanguage} · ${doneCount}/${totalCount} steps done`;

      main.appendChild(title);
      main.appendChild(meta);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-btn';
      delBtn.title = 'Delete saved item';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', async () => {
        try {
          await api(`/api/history/${encodeURIComponent(doc.id)}`, { method: 'DELETE' });
          state.history = state.history.filter((entry) => entry.id !== doc.id);
          if (state.currentDoc && state.currentDoc.id === doc.id) {
            state.currentDoc = null;
            els.resultView.classList.add('hidden');
            els.emptyState.classList.remove('hidden');
          }
          renderHistory();
          showToast('Deleted saved document');
        } catch (err) {
          showToast(err.message);
        }
      });

      item.appendChild(main);
      item.appendChild(delBtn);
      els.historyList.appendChild(item);
    });
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    els.stopSpeakBtn.classList.add('hidden');
    els.speakBtn.classList.remove('hidden');
    els.speechStatus.textContent = 'Ready';
  }

  function renderDocument(doc) {
    stopSpeech();
    state.currentDoc = doc;
    els.emptyState.classList.add('hidden');
    els.resultView.classList.remove('hidden');

    els.resCategory.textContent = doc.category || 'Civic Notice';
    const urgency = (doc.keyFacts && doc.keyFacts.urgency) || 'Medium';
    els.resUrgency.textContent = `${urgency} Urgency`;
    els.resUrgency.className = `tag tag-urgency ${urgency.toLowerCase()}`;
    els.resLang.textContent = `${doc.targetLanguageName || ''} (${doc.targetLanguageNative || doc.targetLanguage})`;
    els.resTitle.textContent = doc.title;

    els.sarvamBadges.innerHTML = '';
    (doc.sarvamProductsUsed || []).forEach((label) => {
      const span = document.createElement('span');
      span.className = 'sarvam-chip';
      span.textContent = label;
      els.sarvamBadges.appendChild(span);
    });

    const facts = doc.keyFacts || {};
    const factEntries = [
      { label: 'Amounts Mentioned', value: (facts.amounts || []).join(', ') || 'None detected' },
      { label: 'Deadlines / Dates', value: (facts.dates || []).join(', ') || 'None detected' },
      { label: 'Clause / Ref IDs', value: (facts.references || []).join(', ') || 'None detected' }
    ];

    els.keyFactsStrip.innerHTML = '';
    factEntries.forEach((f) => {
      const box = document.createElement('div');
      box.className = 'fact-box';
      const lbl = document.createElement('div');
      lbl.className = 'fact-label';
      lbl.textContent = f.label;
      const val = document.createElement('div');
      val.className = 'fact-value';
      val.textContent = f.value;
      box.appendChild(lbl);
      box.appendChild(val);
      els.keyFactsStrip.appendChild(box);
    });

    els.resPlainSummary.textContent = doc.plainSummary || '';
    els.translatedHeading.textContent = `Summary in ${doc.targetLanguageName || doc.targetLanguage}`;
    els.resTranslatedSummary.textContent = doc.translatedSummary || '';

    renderChecklist(doc);

    els.resJargon.innerHTML = '';
    (doc.jargon || []).forEach((item) => {
      const dt = document.createElement('dt');
      dt.textContent = item.term;
      const dd = document.createElement('dd');
      dd.textContent = item.plain;
      els.resJargon.appendChild(dt);
      els.resJargon.appendChild(dd);
    });

    els.resSpeechScript.textContent = doc.speechScript || '';
    if (doc.audioBase64) {
      els.audioPlayer.src = `data:${doc.audioMimeType || 'audio/wav'};base64,${doc.audioBase64}`;
      els.audioPlayer.classList.remove('hidden');
      els.speechStatus.textContent = 'Bulbul TTS audio ready';
    } else {
      els.audioPlayer.removeAttribute('src');
      els.audioPlayer.classList.add('hidden');
      els.speechStatus.textContent = 'Interactive read-aloud preview ready';
    }
  }

  function renderChecklist(doc) {
    const items = doc.checklist || [];
    const doneCount = items.filter((i) => i.done).length;
    els.checklistProgress.textContent = `${doneCount} / ${items.length} done`;
    els.resChecklist.innerHTML = '';

    items.forEach((step) => {
      const li = document.createElement('li');
      li.className = `checklist-item${step.done ? ' done' : ''}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(step.done);
      checkbox.addEventListener('change', async () => {
        try {
          const res = await api(`/api/history/${encodeURIComponent(doc.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ stepId: step.id, done: checkbox.checked })
          });
          state.currentDoc = res.document;
          const idx = state.history.findIndex((h) => h.id === doc.id);
          if (idx >= 0) state.history[idx] = res.document;
          renderChecklist(res.document);
          renderHistory();
        } catch (err) {
          checkbox.checked = !checkbox.checked;
          showToast(err.message);
        }
      });

      const body = document.createElement('div');
      const nativeDiv = document.createElement('div');
      nativeDiv.className = 'step-native native-text';
      nativeDiv.textContent = step.translatedText || step.text;

      const enDiv = document.createElement('div');
      enDiv.className = 'step-en';
      enDiv.textContent = step.text;

      body.appendChild(nativeDiv);
      body.appendChild(enDiv);
      li.appendChild(checkbox);
      li.appendChild(body);
      els.resChecklist.appendChild(li);
    });
  }

  els.docText.addEventListener('input', updateCharCount);

  els.clearBtn.addEventListener('click', () => {
    els.docTitle.value = '';
    els.docText.value = '';
    updateCharCount();
  });

  els.simplifyForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = els.docText.value.trim();
    if (!text) {
      showToast('Please paste document text first.');
      return;
    }

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = 'Simplifying…';

    try {
      const data = await api('/api/simplify', {
        method: 'POST',
        body: JSON.stringify({
          title: els.docTitle.value.trim(),
          text,
          targetLanguage: els.targetLanguage.value
        })
      });
      state.history.unshift(data.document);
      renderHistory();
      renderDocument(data.document);
      showToast(`Simplified into ${data.document.targetLanguageName}`);
    } catch (err) {
      showToast(err.message);
    } finally {
      els.submitBtn.disabled = false;
      els.submitBtn.textContent = 'Simplify & Translate';
    }
  });

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.currentDoc) return;
      const text =
        btn.dataset.copy === 'plain'
          ? state.currentDoc.plainSummary
          : state.currentDoc.translatedSummary;
      try {
        await navigator.clipboard.writeText(text || '');
        showToast('Copied to clipboard');
      } catch {
        showToast('Copy unavailable in this browser context');
      }
    });
  });

  els.speakBtn.addEventListener('click', () => {
    if (!state.currentDoc) return;
    if (state.currentDoc.audioBase64) {
      els.audioPlayer.play().catch(() => {});
      return;
    }
    if (!('speechSynthesis' in window)) {
      showToast('Speech synthesis not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(state.currentDoc.speechScript || '');
    utterance.lang = state.currentDoc.targetLanguage || 'hi-IN';
    utterance.onstart = () => {
      els.speakBtn.classList.add('hidden');
      els.stopSpeakBtn.classList.remove('hidden');
      els.speechStatus.textContent = `Reading in ${state.currentDoc.targetLanguageName}…`;
    };
    utterance.onend = stopSpeech;
    utterance.onerror = stopSpeech;
    window.speechSynthesis.speak(utterance);
  });

  els.stopSpeakBtn.addEventListener('click', stopSpeech);

  const askForm = document.getElementById('askForm');
  const askInput = document.getElementById('askInput');
  const askBtn = document.getElementById('askBtn');
  const askAnswer = document.getElementById('askAnswer');
  if (askForm) {
    askForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.currentDoc) return;
      const q = (askInput.value || '').trim();
      if (!q) return;
      askBtn.disabled = true;
      askBtn.textContent = 'Asking...';
      try {
        const res = await api('/api/ask', {
          method: 'POST',
          body: JSON.stringify({
            question: q,
            documentText: state.currentDoc.originalText || state.currentDoc.plainSummary,
            targetLanguage: state.currentDoc.targetLanguage || 'hi-IN'
          })
        });
        askAnswer.textContent = res.translatedAnswer
          ? `${res.translatedAnswer}\n\n(${res.answer})`
          : res.answer;
      } catch (err) {
        askAnswer.textContent = err.message;
      } finally {
        askBtn.disabled = false;
        askBtn.textContent = 'Ask';
      }
    });
  }

  async function init() {
    try {
      const [health, samples, history] = await Promise.all([
        api('/api/health'),
        api('/api/samples'),
        api('/api/history')
      ]);

      state.languages = health.supportedLanguages || [];
      state.samples = samples.samples || [];
      state.history = history.documents || [];

      if (health.mode === 'live') {
        els.modeBadge.textContent = 'Sarvam AI Live';
        els.modeBadge.classList.add('live');
      } else {
        els.modeBadge.textContent = 'Local Simulation Mode';
      }

      renderLanguages();
      renderSamples();
      renderHistory();
      updateCharCount();

      if (state.history.length > 0) {
        renderDocument(state.history[0]);
      }
    } catch (err) {
      els.modeBadge.textContent = 'Connection Error';
      showToast(err.message);
    }
  }

  init();
})();
