'use strict';
const $ = id => document.getElementById(id), ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FREQUENCIES = {
  fr: [.07636,.00901,.03260,.03669,.14715,.01066,.01066,.00737,.07529,.00613,.00049,.05456,.02968,.07095,.05796,.02521,.01362,.06693,.07948,.07244,.00631,.01838,.00049,.00427,.00128,.00326],
  en: [0.082,0.015,0.028,0.043,0.127,0.022,0.020,0.061,0.070,0.0015,0.008,0.040,0.024,0.067,0.075,0.019,0.0010,0.060,0.063,0.091,0.028,0.010,0.024,0.0015,0.020,0.0007]
};
const SAMPLE = `Dans les villages de France, la vie suit souvent le rythme des saisons. Au printemps, les chemins bordes de haies se couvrent de fleurs et les habitants reprennent leurs travaux dehors. Le marche du samedi rassemble les familles autour des etals. On y choisit des pommes, du pain encore chaud, des fromages, des legumes et quelques bouquets. Les commercants prennent le temps de parler avec leurs clients et de raconter les nouvelles du canton.`;
const FALLBACK_FR = 'Les lettres les plus frequentes du francais aident a retrouver un message chiffre. Un long texte offre de meilleurs indices qu une phrase tres courte. Comparez les lettres, essayez chaque decalage, puis lisez le resultat pour verifier son sens.';
const FALLBACK_EN = 'Common letters in English help reveal a coded message. A longer passage gives better clues than a very short sentence. Compare the letters, try each shift, and read the result to check its meaning.';
let currentMap = guessedMapping(''), currentKey = randomKey(), loadToken = 0;
function normalize(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
function counts(text) { const arr = Array(26).fill(0); for (const c of normalize(text)) if (c >= 'A' && c <= 'Z') arr[c.charCodeAt(0) - 65]++; return { arr, total: arr.reduce((a, b) => a + b, 0) }; }
function transform(text, map) { return Array.from(text, ch => { const parts = ch.normalize('NFD'), base = parts[0].toUpperCase(); if (base.length === 1 && base >= 'A' && base <= 'Z') { const mapped = map[base.charCodeAt(0) - 65], letter = ch === ch.toLowerCase() ? mapped.toLowerCase() : mapped; return (letter + parts.slice(1)).normalize('NFC'); } return ch; }).join(''); }
function shiftMap(shift) { return Array.from(ALPHA, (_, i) => ALPHA[(i - shift + 26) % 26]); }
function encrypt(text, type, shift, key) { if (type === 'cesar') return transform(text, Array.from(ALPHA, (_, i) => ALPHA[(i + shift) % 26])); const k = normalize(key).replace(/[^A-Z]/g, ''); if (k.length !== 26 || new Set(k).size !== 26) return text; return transform(text, Array.from(ALPHA, (_, i) => k[i])); }
function chiSquared(text, language = 'fr') { const { arr, total } = counts(text), rawFreq = FREQUENCIES[language] || FREQUENCIES.fr, freqTotal = rawFreq.reduce((sum, value) => sum + value, 0), freq = rawFreq.map(value => value / freqTotal); if (!total) return Infinity; let score = 0; for (let i = 0; i < 26; i++) { const expected = total * freq[i]; score += (arr[i] - expected) ** 2 / expected; } return score; }
function crackCaesar(text, language = 'fr') { return Array.from({ length: 26 }, (_, shift) => { const decoded = transform(text, shiftMap(shift)); return { shift, score: chiSquared(decoded, language), decoded }; }).sort((a, b) => a.score - b.score); }
function rankedLetters(text) { const { arr } = counts(text); return ALPHA.split('').map((letter, i) => ({ letter, count: arr[i] })).sort((a, b) => b.count - a.count); }
function guessedMapping(text, language = 'fr') { const cipherRank = rankedLetters(text), rawFreq = FREQUENCIES[language] || FREQUENCIES.fr, freqTotal = rawFreq.reduce((sum, value) => sum + value, 0), freq = rawFreq.map(value => value / freqTotal); const referenceRank = ALPHA.split('').map((letter, i) => ({ letter, freq: freq[i] })).sort((a, b) => b.freq - a.freq); const map = Array(26); cipherRank.forEach((item, i) => { map[item.letter.charCodeAt(0) - 65] = referenceRank[i].letter; }); return map; }
function randomKey() { const letters = ALPHA.split(''); for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; } return letters.join(''); }
function draw(text) { const can = $('chart'), ctx = can.getContext('2d'), ratio = window.devicePixelRatio || 1, w = can.clientWidth || 800, h = can.clientHeight || 260; can.width = w * ratio; can.height = h * ratio; ctx.scale(ratio, ratio); ctx.fillStyle = '#171b2b'; ctx.fillRect(0, 0, w, h); const { arr, total } = counts(text), freqRaw = FREQUENCIES[$('language').value], freqTotal = freqRaw.reduce((sum, value) => sum + value, 0), freq = freqRaw.map(value => value / freqTotal), left = 32, top = 14, chartH = h - 45, slot = (w - left - 8) / 26, max = .17; ctx.font = '11px system-ui'; for (let i = 0; i < 26; i++) { const val = total ? arr[i] / total : 0, bh = Math.min(val, max) / max * chartH, x = left + i * slot; ctx.fillStyle = '#00ff90'; ctx.fillRect(x + 2, top + chartH - bh, Math.max(2, slot - 4), bh); const y = top + chartH - Math.min(freq[i], max) / max * chartH; ctx.fillStyle = '#eaeaf0'; ctx.fillRect(x, y, Math.max(2, slot - 1), 2); ctx.fillText(ALPHA[i], x + 1, h - 10); } }
function renderCandidates(cipher, language) { const ranked = crackCaesar(cipher, language), candidates = ranked.slice(0, 5); $('bestRecovered').value = ranked.length && ranked[0].decoded ? ranked[0].decoded : '(vide)'; $('candidates').innerHTML = candidates.map((item, i) => { const excerpt = item.decoded.slice(0, 40) + (item.decoded.length > 40 ? '...' : ''); return `<tr${i === 0 ? ' class="best"' : ''}><td>${i + 1}</td><td>${item.shift}</td><td>${Number.isFinite(item.score) ? item.score.toFixed(2) : '-'}</td><td>${escapeHtml(excerpt)}</td></tr>`; }).join(''); }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function renderMapping(cipher) { const mapWrap = $('mapping'); mapWrap.innerHTML = ''; currentMap.forEach((value, i) => { const label = document.createElement('label'); label.className = 'map-item'; label.textContent = ALPHA[i] + ' -> '; const input = document.createElement('input'); input.maxLength = 1; input.value = value; input.setAttribute('aria-label', 'Lettre estimee pour ' + ALPHA[i]); input.addEventListener('input', () => { const val = normalize(input.value).replace(/[^A-Z]/g, '').slice(0, 1); if (!val) { input.value = currentMap[i]; return; } const old = currentMap[i], other = currentMap.indexOf(val); currentMap[i] = val; if (other !== -1 && other !== i) currentMap[other] = old; renderMapping(cipher); renderSub(cipher); }); label.appendChild(input); mapWrap.appendChild(label); }); }
function renderSub(cipher) { $('subRecovered').value = transform(cipher, currentMap) || '(vide)'; }
function analyze() { const type = $('cipherType').value, shift = Math.max(0, Math.min(25, Number($('shift').value) || 0)), language = $('language').value, source = $('source').value, cipher = encrypt(source, type, shift, currentKey); $('ciphertext').value = cipher || '(vide)'; draw(cipher); $('caesarResults').hidden = type !== 'cesar'; $('subResults').hidden = type === 'cesar'; $('keyBox').hidden = type === 'cesar'; $('newKey').hidden = type === 'cesar'; $('shortHint').hidden = type !== 'substitution' || counts(source).total >= 300; if (type === 'cesar') renderCandidates(cipher, language); else { $('key').textContent = currentKey; currentMap = guessedMapping(cipher, language); renderMapping(cipher); renderSub(cipher); } }
function loadTextSource(language) {
  const token = ++loadToken;
  const filename = language === 'en' ? 'texte-en.txt' : 'texte-fr.txt';
  fetch(filename).then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.text(); }).then(text => {
    if (!text.trim()) throw new Error('Fichier vide');
    $('source').value = text;
    $('language').value = language;
    $('loadStatus').hidden = true;
    analyze();
  }).catch(() => {
    if (token !== loadToken || $('textSource').value !== language) return;
    $('source').value = language === 'en' ? FALLBACK_EN : FALLBACK_FR;
    $('language').value = language;
    $('loadStatus').textContent = filename + ' non charge; texte integre utilise. Pour charger les fichiers, servez ce dossier avec python3 -m http.server.';
    $('loadStatus').hidden = false;
    analyze();
  });
}
function mode() { const isCaesar = $('cipherType').value === 'cesar'; $('shiftBox').hidden = !isCaesar; $('keyBox').hidden = isCaesar; if (!isCaesar) currentKey = randomKey(); analyze(); }
if (typeof document !== 'undefined') {
  $('source').addEventListener('input', () => { loadToken++; $('textSource').value = 'free'; analyze(); });
  $('textSource').addEventListener('change', () => {
    if ($('textSource').value === 'free') return;
    loadTextSource($('textSource').value);
  });
  $('cipherType').addEventListener('change', mode);
  $('language').addEventListener('change', analyze);
  $('shift').addEventListener('input', analyze);
  $('newKey').addEventListener('click', () => { currentKey = randomKey(); analyze(); });
  $('sample').addEventListener('click', () => { loadToken++; $('textSource').value = 'free'; $('source').value = SAMPLE; analyze(); });
  window.addEventListener('resize', () => draw($('ciphertext').value));
  analyze();
  loadTextSource('fr');
}
if (typeof module !== 'undefined') module.exports = { ALPHA, SAMPLE, FALLBACK_FR, FALLBACK_EN, FREQUENCIES, normalize, counts, transform, encrypt, chiSquared, crackCaesar, guessedMapping };
