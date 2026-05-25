// X Article Reader — content script
// X-specific DOM injection. Defers all TTS state to TtsReader (engine.js).

(function () {
  const TWEET_SELECTOR = 'article[data-testid="tweet"]';
  const TWEET_TEXT_SELECTOR = '[data-testid="tweetText"]';
  const ACTION_BAR_SELECTOR = '[role="group"]';
  const BUTTON_CLASS = 'x-reader-btn';
  const PANEL_CLASS = 'x-reader-panel';

  let reader = null;
  let panel = null;
  let settings = { rate: 1.0, voiceURI: null };

  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['rate', 'voiceURI'], (data) => {
        if (typeof data.rate === 'number') settings.rate = data.rate;
        if (typeof data.voiceURI === 'string') settings.voiceURI = data.voiceURI;
        resolve();
      });
    });
  }

  function saveSettings(patch) {
    Object.assign(settings, patch);
    chrome.storage.local.set(patch);
  }

  function debounce(fn, ms) {
    let id = null;
    return (...args) => {
      clearTimeout(id);
      id = setTimeout(() => fn(...args), ms);
    };
  }

  function injectButtons() {
    const articles = document.querySelectorAll(TWEET_SELECTOR);
    for (const article of articles) {
      if (article.querySelector(`.${BUTTON_CLASS}`)) continue;
      const actionBar = article.querySelector(ACTION_BAR_SELECTOR);
      if (!actionBar) continue;

      const btn = document.createElement('button');
      btn.className = BUTTON_CLASS;
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Listen to this post');
      btn.title = 'Listen to this post';
      btn.textContent = '🎧';

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        readArticle(article);
      });

      actionBar.appendChild(btn);
    }
  }

  function extractText(article) {
    const els = article.querySelectorAll(TWEET_TEXT_SELECTOR);
    let text = '';
    els.forEach((el) => {
      text += el.innerText.trim() + '\n';
    });
    return text.trim();
  }

  async function readArticle(article) {
    const text = extractText(article);
    if (!text) {
      flash('No text found in this post');
      return;
    }

    if (!reader) reader = new TtsReader({ rate: settings.rate, voiceURI: settings.voiceURI });
    reader.load(text);
    await ensurePanel();
    reader.play();
  }

  function flash(message) {
    const note = document.createElement('div');
    note.className = 'x-reader-toast';
    note.textContent = message;
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 2500);
  }

  async function ensurePanel() {
    if (panel) return;

    panel = document.createElement('div');
    panel.className = PANEL_CLASS;
    panel.innerHTML = `
      <div class="x-reader-header">
        <span class="x-reader-title">🎧 Listening</span>
        <button class="x-reader-close" aria-label="Close">✕</button>
      </div>
      <div class="x-reader-progress"><div class="x-reader-progress-bar"></div></div>
      <div class="x-reader-text" aria-live="polite"></div>
      <div class="x-reader-controls">
        <button class="x-reader-rewind" aria-label="Previous sentence" title="Previous sentence (←)">⏮</button>
        <button class="x-reader-play" aria-label="Play or pause" title="Play / Pause (Space)">▶</button>
        <button class="x-reader-forward" aria-label="Next sentence" title="Next sentence (→)">⏭</button>
        <button class="x-reader-stop" aria-label="Stop" title="Stop">⏹</button>
      </div>
      <div class="x-reader-settings">
        <label class="x-reader-row">
          <span>Speed</span>
          <input type="range" class="x-reader-rate" min="0.5" max="2.0" step="0.1" />
          <span class="x-reader-rate-value"></span>
        </label>
        <label class="x-reader-row">
          <span>Voice</span>
          <select class="x-reader-voice"></select>
        </label>
      </div>
    `;
    document.body.appendChild(panel);
    bindPanelEvents();
    bindReaderEvents();
    await populateVoices();
    syncPanel();
  }

  function bindPanelEvents() {
    panel.querySelector('.x-reader-close').addEventListener('click', closePanel);
    panel.querySelector('.x-reader-stop').addEventListener('click', () => reader.stop());
    panel.querySelector('.x-reader-play').addEventListener('click', () => reader.togglePlayPause());
    panel.querySelector('.x-reader-rewind').addEventListener('click', () => reader.skipBackward());
    panel.querySelector('.x-reader-forward').addEventListener('click', () => reader.skipForward());

    const rate = panel.querySelector('.x-reader-rate');
    rate.value = String(settings.rate);
    panel.querySelector('.x-reader-rate-value').textContent = `${settings.rate.toFixed(1)}x`;
    rate.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      reader.setRate(val);
      saveSettings({ rate: val });
      panel.querySelector('.x-reader-rate-value').textContent = `${val.toFixed(1)}x`;
    });

    const voice = panel.querySelector('.x-reader-voice');
    voice.addEventListener('change', (e) => {
      const uri = e.target.value || null;
      reader.setVoice(uri);
      saveSettings({ voiceURI: uri });
    });

    document.addEventListener('keydown', handleShortcut);
  }

  function bindReaderEvents() {
    reader.on('state', (state) => {
      const playBtn = panel?.querySelector('.x-reader-play');
      if (playBtn) playBtn.textContent = state === 'playing' ? '❚❚' : '▶';
      if (state === 'ended') updateProgress(1);
    });
    reader.on('sentence', () => {
      renderTextDisplay();
      updateProgress(reader.getProgress());
    });
    reader.on('word', ({ charIndex, charLength }) => {
      highlightWord(charIndex, charLength);
    });
    reader.on('loaded', () => {
      renderTextDisplay();
      updateProgress(0);
    });
  }

  async function populateVoices() {
    const voices = await TtsReader.loadVoices();
    const select = panel.querySelector('.x-reader-voice');
    select.innerHTML = '';

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Default';
    select.appendChild(defaultOpt);

    const sorted = [...voices].sort((a, b) => {
      const aEn = a.lang.startsWith('en') ? 0 : 1;
      const bEn = b.lang.startsWith('en') ? 0 : 1;
      if (aEn !== bEn) return aEn - bEn;
      return a.name.localeCompare(b.name);
    });

    for (const v of sorted) {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      select.appendChild(opt);
    }

    if (settings.voiceURI) select.value = settings.voiceURI;
  }

  function syncPanel() {
    renderTextDisplay();
    updateProgress(reader.getProgress());
  }

  function renderTextDisplay() {
    const textDiv = panel.querySelector('.x-reader-text');
    const current = reader.currentIndex;
    textDiv.innerHTML = reader.sentences
      .map((sentence, i) => {
        const cls = i === current ? 'current' : '';
        const id = i === current ? 'id="x-reader-current"' : '';
        return `<span class="${cls}" ${id}>${escapeHtml(sentence)}</span>`;
      })
      .join(' ');
    const active = textDiv.querySelector('#x-reader-current');
    if (active) active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function highlightWord(charIndex, charLength) {
    if (!charLength) return;
    const active = panel?.querySelector('#x-reader-current');
    if (!active) return;
    const sentence = reader.sentences[reader.currentIndex] || '';
    const before = escapeHtml(sentence.slice(0, charIndex));
    const word = escapeHtml(sentence.slice(charIndex, charIndex + charLength));
    const after = escapeHtml(sentence.slice(charIndex + charLength));
    active.innerHTML = `${before}<mark>${word}</mark>${after}`;
  }

  function updateProgress(fraction) {
    const bar = panel?.querySelector('.x-reader-progress-bar');
    if (bar) bar.style.width = `${Math.round(fraction * 100)}%`;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function handleShortcut(e) {
    if (!panel) return;
    const target = e.target;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;

    switch (e.key) {
      case ' ':
        e.preventDefault();
        reader.togglePlayPause();
        break;
      case 'ArrowRight':
        e.preventDefault();
        reader.skipForward();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        reader.skipBackward();
        break;
      case 'Escape':
        e.preventDefault();
        closePanel();
        break;
    }
  }

  function closePanel() {
    if (reader) reader.stop();
    if (panel) {
      panel.remove();
      panel = null;
    }
    document.removeEventListener('keydown', handleShortcut);
  }

  function init() {
    const debouncedInject = debounce(injectButtons, 150);
    const observer = new MutationObserver(debouncedInject);
    observer.observe(document.body, { childList: true, subtree: true });

    injectButtons();
    console.log('[X Reader] initialized');
  }

  loadSettings().then(init);
})();
