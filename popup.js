// Popup settings panel — reads/writes chrome.storage.local.
// Content scripts pick up the new values on next utterance / panel open.

const rateEl = document.getElementById('rate');
const rateValEl = document.getElementById('rate-val');
const voiceEl = document.getElementById('voice');
const statusEl = document.getElementById('status');

function flash(message) {
  statusEl.textContent = message;
  statusEl.classList.add('show');
  clearTimeout(flash._id);
  flash._id = setTimeout(() => statusEl.classList.remove('show'), 1200);
}

function loadVoices() {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const existing = synth.getVoices();
    if (existing.length) {
      resolve(existing);
      return;
    }
    synth.addEventListener('voiceschanged', () => resolve(synth.getVoices()), { once: true });
    setTimeout(() => resolve(synth.getVoices()), 600);
  });
}

async function init() {
  // Load saved settings.
  const stored = await new Promise((r) => chrome.storage.local.get(['rate', 'voiceURI'], r));
  const rate = typeof stored.rate === 'number' ? stored.rate : 1.0;
  const voiceURI = stored.voiceURI || '';

  rateEl.value = String(rate);
  rateValEl.textContent = `${rate.toFixed(1)}x`;

  // Populate voices.
  const voices = await loadVoices();
  voiceEl.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'System default';
  voiceEl.appendChild(defaultOpt);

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
    voiceEl.appendChild(opt);
  }
  voiceEl.value = voiceURI;

  // Event listeners.
  rateEl.addEventListener('input', () => {
    const val = parseFloat(rateEl.value);
    rateValEl.textContent = `${val.toFixed(1)}x`;
    chrome.storage.local.set({ rate: val }, () => flash('Saved'));
  });

  voiceEl.addEventListener('change', () => {
    chrome.storage.local.set({ voiceURI: voiceEl.value || null }, () => flash('Saved'));
  });
}

init();
