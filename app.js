'use strict';

const el = id => document.getElementById(id);
const STORAGE_LANG_KEY = 'no-posten-size.language';
const STORAGE_STATE_KEY = 'no-posten-size.state.v1';

const PRESETS = Object.freeze({
  a4:   { lengthCm: 32, widthCm: 23, heightCm: 0.4, weightG: 80, unit: 'g' },
  book: { lengthCm: 24, widthCm: 17, heightCm: 4,   weightG: 650, unit: 'g' },
  finn: { lengthCm: 30, widthCm: 22, heightCm: 10,  weightG: 1800, unit: 'kg' },
  box:  { lengthCm: 60, widthCm: 40, heightCm: 40,  weightG: 18000, unit: 'kg' }
});

const OPTION_NAMES = Object.freeze({
  'brev-lite': 'nameBrevLite',
  'brev-stort': 'nameBrevStort',
  'brev-ekstra': 'nameBrevEkstra',
  'brev-pluss': 'nameBrevPluss',
  'pakke-liten': 'namePakkeLiten',
  'pakke-stor': 'namePakkeStor'
});

const OPTION_LIMITS = Object.freeze({
  'brev-lite': 'limitBrevLite',
  'brev-stort': 'limitBrevStort',
  'brev-ekstra': 'limitBrevEkstra',
  'brev-pluss': 'limitBrevPluss',
  'pakke-liten': 'limitPakkeLiten',
  'pakke-stor': 'limitPakkeStor'
});

let state = {
  lengthCm: 32,
  widthCm: 23,
  heightCm: 0.4,
  weightG: 80,
  unit: 'g',
  tariff: '2026',
  channel: 'online',
  mailboxPickup: false,
  rollOrUnpacked: false,
  cod: false,
  activePreset: 'a4',
  activeTab: 'calc'
};

let previousSnapshot = null;
let toastTimer = 0;

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');

function showToast(message, durationMs = 2200, actionLabel = null, onAction = null) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = '';
  const span = document.createElement('span');
  span.textContent = String(message ?? '');
  toast.append(span);
  if (actionLabel && typeof onAction === 'function') {
    toast.style.pointerEvents = 'auto';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = actionLabel;
    btn.style.marginInlineStart = '10px';
    btn.style.minHeight = '44px';
    btn.style.minWidth = '44px';
    btn.style.padding = '4px 12px';
    btn.style.borderRadius = '999px';
    btn.style.background = '#e5eee9';
    btn.style.color = '#222b25';
    btn.style.fontWeight = '700';
    btn.onclick = () => {
      hideToast();
      onAction();
    };
    toast.append(btn);
  } else {
    toast.style.pointerEvents = 'none';
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(STORAGE_LANG_KEY)); } catch {}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatNok(ore, lang) {
  const kr = Math.round(ore / 100);
  return `${kr} kr`;
}

function formatCm(val, lang) {
  const str = Number.isInteger(val) ? String(val) : String(Math.round(val * 10) / 10);
  return lang === 'nb' ? str.replace('.', ',') : str;
}

function formatWeight(grams, unit, lang) {
  if (unit === 'kg' || grams >= 1000) {
    const kg = Math.round((grams / 1000) * 100) / 100;
    const s = String(kg);
    return (lang === 'nb' ? s.replace('.', ',') : s) + ' kg';
  }
  return `${Math.round(grams)} g`;
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    if (Number.isFinite(Number(parsed.lengthCm)) && Number(parsed.lengthCm) > 0) state.lengthCm = Number(parsed.lengthCm);
    if (Number.isFinite(Number(parsed.widthCm)) && Number(parsed.widthCm) > 0) state.widthCm = Number(parsed.widthCm);
    if (Number.isFinite(Number(parsed.heightCm)) && Number(parsed.heightCm) > 0) state.heightCm = Number(parsed.heightCm);
    if (Number.isFinite(Number(parsed.weightG)) && Number(parsed.weightG) > 0) state.weightG = Number(parsed.weightG);
    if (parsed.unit === 'g' || parsed.unit === 'kg') state.unit = parsed.unit;
    if (parsed.tariff === '2025' || parsed.tariff === '2026') state.tariff = parsed.tariff;
    if (parsed.channel === 'online' || parsed.channel === 'counter') state.channel = parsed.channel;
    state.mailboxPickup = Boolean(parsed.mailboxPickup);
    state.rollOrUnpacked = Boolean(parsed.rollOrUnpacked);
    state.cod = Boolean(parsed.cod);
    state.activePreset = typeof parsed.activePreset === 'string' ? parsed.activePreset : '';
  } catch {
    try { localStorage.removeItem(STORAGE_STATE_KEY); } catch {}
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify({
      lengthCm: state.lengthCm,
      widthCm: state.widthCm,
      heightCm: state.heightCm,
      weightG: state.weightG,
      unit: state.unit,
      tariff: state.tariff,
      channel: state.channel,
      mailboxPickup: state.mailboxPickup,
      rollOrUnpacked: state.rollOrUnpacked,
      cod: state.cod,
      activePreset: state.activePreset
    }));
  } catch {}
}

function syncInputsFromState() {
  el('dimL').value = String(state.lengthCm);
  el('dimB').value = String(state.widthCm);
  el('dimH').value = String(state.heightCm);
  if (state.unit === 'kg') {
    el('weightInput').value = String(Math.round((state.weightG / 1000) * 100) / 100);
    el('weightInput').step = '0.1';
    el('weightInput').min = '0.01';
    el('weightInput').max = '100';
  } else {
    el('weightInput').value = String(Math.round(state.weightG));
    el('weightInput').step = '10';
    el('weightInput').min = '1';
    el('weightInput').max = '100000';
  }
  el('unitG').classList.toggle('is-selected', state.unit === 'g');
  el('unitG').setAttribute('aria-pressed', String(state.unit === 'g'));
  el('unitKg').classList.toggle('is-selected', state.unit === 'kg');
  el('unitKg').setAttribute('aria-pressed', String(state.unit === 'kg'));

  el('chanOnline').classList.toggle('is-selected', state.channel === 'online');
  el('chanOnline').setAttribute('aria-pressed', String(state.channel === 'online'));
  el('chanCounter').classList.toggle('is-selected', state.channel === 'counter');
  el('chanCounter').setAttribute('aria-pressed', String(state.channel === 'counter'));

  el('tariff2026').classList.toggle('is-selected', state.tariff === '2026');
  el('tariff2026').setAttribute('aria-pressed', String(state.tariff === '2026'));
  el('tariff2025').classList.toggle('is-selected', state.tariff === '2025');
  el('tariff2025').setAttribute('aria-pressed', String(state.tariff === '2025'));

  el('optMailbox').checked = state.mailboxPickup;
  el('optRoll').checked = state.rollOrUnpacked;
  el('optCod').checked = state.cod;

  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.classList.toggle('is-active', btn.dataset.preset === state.activePreset);
  }
}

function makeBadge(text, cls = '') {
  const span = document.createElement('span');
  span.className = cls ? `badge ${cls}` : 'badge';
  span.textContent = text;
  return span;
}

function makeSvgStatus(ok) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ok ? 'M20 6 9 17l-5-5' : 'M18 6 6 18M6 6l12 12');
  svg.append(path);
  return svg;
}

function updateSlotGauge(T, zone, lang) {
  const gaugeWidthMap = {
    '0.5': Math.max(12, Math.min(68, (T / 0.5) * 66)),
    '2': 68 + ((T - 0.5) / 1.5) * 68,
    '7': 136 + ((T - 2) / 5) * 68,
    '12': 204 + ((T - 7) / 5) * 68,
    '60': 272 + ((T - 12) / 48) * 64,
    'over60': 336
  };
  const width = Math.round(gaugeWidthMap[zone] ?? 40);
  const fill = el('sgFill');
  if (fill) fill.setAttribute('width', String(Math.max(8, Math.min(336, width))));
  el('gaugeReadout').textContent = `${formatCm(T, lang)} cm`;

  const activeMap = { '0.5': 'sgLbl05', '2': 'sgLbl2', '7': 'sgLbl7', '12': 'sgLbl12', '60': 'sgLbl60' };
  for (const [z, id] of Object.entries(activeMap)) {
    const node = el(id);
    if (node) node.classList.toggle('is-active', z === zone);
  }
}

function render() {
  const lang = currentLang();
  const t = messages[lang];
  const res = evaluateShipment(state);
  const { config, options, recommended, cheapestTracked, tipType, thicknessZone, reviewOverdue } = res;

  el('reviewDueBanner').hidden = !reviewOverdue;
  el('sortedDims').textContent = `${t.sortedDimsPrefix} ${formatCm(config.dims.L, lang)} × ${formatCm(config.dims.W, lang)} × ${formatCm(config.dims.T, lang)} cm`;
  el('heroTariffPill').textContent = `${config.tariff === '2026' ? '2026–' : '2025'} · ${config.channel === 'online' ? 'posten.no' : 'Posten'}`;

  const heroCard = el('heroCard');
  const heroBadges = el('heroBadges');
  heroBadges.textContent = '';

  if (recommended) {
    heroCard.classList.remove('is-over');
    el('heroKicker').textContent = t.heroKickerBest;
    el('heroService').textContent = t[OPTION_NAMES[recommended.id]];
    el('heroPrice').textContent = formatNok(recommended.totalOre, lang);

    heroBadges.append(makeBadge(recommended.tracked ? t.trackedYes : t.trackedNo, recommended.tracked ? 'is-tracked' : ''));
    if (recommended.counterOnly) heroBadges.append(makeBadge(t.counterOnlyBadge, 'is-warn'));
    if (recommended.onlineOnly) heroBadges.append(makeBadge(t.onlineOnlyBadge));
    if (recommended.id === 'pakke-liten' && config.mailboxPickup) heroBadges.append(makeBadge(t.mailboxBadge));
    if (recommended.id === 'pakke-stor' && recommended.handlingOre > 0) heroBadges.append(makeBadge(t.handlingBadge, 'is-warn'));
    if (recommended.id === 'pakke-stor' && recommended.codOre > 0) heroBadges.append(makeBadge(t.codBadge));

    let marginStr = '';
    if (recommended.id === 'brev-pluss') marginStr = t.marginSum.replace('{margin}', formatCm(recommended.marginCm, lang));
    else if (recommended.id === 'pakke-stor') marginStr = t.marginLength.replace('{margin}', formatCm(recommended.marginCm, lang));
    else marginStr = t.marginThickness.replace('{margin}', formatCm(recommended.marginCm, lang));
    heroBadges.append(makeBadge(marginStr));

    const altEl = el('heroTrackedAlt');
    if (!recommended.tracked && cheapestTracked) {
      altEl.hidden = false;
      altEl.textContent = `${t.cheapestTrackedLabel} ${t[OPTION_NAMES[cheapestTracked.id]]} (${formatNok(cheapestTracked.totalOre, lang)})`;
    } else {
      altEl.hidden = true;
    }

    const tipEl = el('heroTip');
    if (tipType === 'litenSmallUpgrade' && cheapestTracked) {
      tipEl.hidden = false;
      tipEl.textContent = t.tipLitenSmallUpgrade.replace('{diff}', formatNok(cheapestTracked.totalOre - recommended.totalOre, lang));
    } else if (tipType === 'litenCheaperTracked') {
      tipEl.hidden = false;
      tipEl.textContent = t.tipLitenCheaperTracked;
    } else if (tipType === 'litenBeatsBrevPluss') {
      const pluss = options.find(o => o.id === 'brev-pluss');
      tipEl.hidden = false;
      tipEl.textContent = t.tipLitenBeatsBrevPluss
        .replace('{liten}', formatNok(recommended.totalOre, lang))
        .replace('{pluss}', formatNok(pluss.totalOre, lang))
        .replace('{saved}', formatNok(pluss.totalOre - recommended.totalOre, lang));
    } else {
      tipEl.hidden = true;
    }
  } else {
    heroCard.classList.add('is-over');
    el('heroKicker').textContent = t.heroKickerOver;
    el('heroService').textContent = t.heroKickerOver;
    el('heroPrice').textContent = '—';
    heroBadges.append(makeBadge(t.overAllText, 'is-warn'));
    el('heroTrackedAlt').hidden = true;
    el('heroTip').hidden = true;
  }

  updateSlotGauge(config.dims.T, thicknessZone, lang);

  const tbody = el('ratesBody');
  tbody.textContent = '';
  for (const opt of options) {
    const tr = document.createElement('tr');
    if (opt.isBestValue) tr.className = 'is-best';
    else if (!opt.eligible) tr.className = 'is-disabled';

    const tdSvc = document.createElement('td');
    const nameSpan = document.createElement('span');
    nameSpan.className = 'svc-name';
    nameSpan.textContent = t[OPTION_NAMES[opt.id]];
    const subSpan = document.createElement('span');
    subSpan.className = 'svc-sub';
    const parts = [opt.tracked ? t.trackedYes : t.trackedNo];
    if (opt.counterOnly) parts.push(t.counterOnlyBadge);
    if (opt.onlineOnly) parts.push(t.onlineOnlyBadge);
    subSpan.textContent = parts.join(' · ');
    tdSvc.append(nameSpan, subSpan);

    const tdLimits = document.createElement('td');
    tdLimits.textContent = t[OPTION_LIMITS[opt.id]];

    const tdStatus = document.createElement('td');
    const fitWrap = document.createElement('span');
    fitWrap.className = `fit-cell ${opt.eligible ? 'is-ok' : 'is-no'}`;
    fitWrap.append(makeSvgStatus(opt.eligible));
    const statusTxt = document.createElement('span');
    statusTxt.textContent = opt.isBestValue ? t.statusBest : (opt.eligible ? t.statusFits : t[opt.reasonKey]);
    fitWrap.append(statusTxt);
    tdStatus.append(fitWrap);

    const tdPrice = document.createElement('td');
    tdPrice.className = 'num-col tabular';
    tdPrice.textContent = opt.eligible ? formatNok(opt.totalOre, lang) : '—';

    tr.append(tdSvc, tdLimits, tdStatus, tdPrice);
    tbody.append(tr);
  }

  el('printMetaLine').textContent = t.printInputSummary
    .replace('{L}', formatCm(config.dims.L, lang))
    .replace('{W}', formatCm(config.dims.W, lang))
    .replace('{T}', formatCm(config.dims.T, lang))
    .replace('{weight}', formatWeight(config.weightG, state.unit, lang))
    .replace('{channel}', config.channel === 'online' ? t.channelOnline : t.channelCounter)
    .replace('{tariff}', config.tariff === '2026' ? t.tariff2026 : t.tariff2025);
}

function setTab(tab) {
  state.activeTab = tab === 'rates' ? 'rates' : 'calc';
  const isCalc = state.activeTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabRates').setAttribute('aria-selected', String(!isCalc));
  el('panelInputs').classList.toggle('is-tab-hidden', !isCalc);
  el('panelRates').classList.toggle('is-tab-hidden', isCalc);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    const params = new URLSearchParams({ app: 'no-posten-size', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(STORAGE_LANG_KEY, choice);
    else localStorage.removeItem(STORAGE_LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${t.shareSummary} — ${url}` : t.shareSummary;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: t.shareSummary, url } : { title, text: t.shareSummary });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

el('tabCalc').onclick = () => setTab('calc');
el('tabRates').onclick = () => setTab('rates');

function applyPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  state.lengthCm = p.lengthCm;
  state.widthCm = p.widthCm;
  state.heightCm = p.heightCm;
  state.weightG = p.weightG;
  state.unit = p.unit;
  state.activePreset = key;
  syncInputsFromState();
  saveState();
  render();
}

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.onclick = () => applyPreset(btn.dataset.preset);
}

function handleDimInput(id, key) {
  el(id).oninput = () => {
    const val = Number(el(id).value);
    if (Number.isFinite(val) && val > 0) {
      state[key] = val;
      state.activePreset = '';
      for (const btn of document.querySelectorAll('.preset-btn')) btn.classList.remove('is-active');
      saveState();
      render();
    }
  };
}
handleDimInput('dimL', 'lengthCm');
handleDimInput('dimB', 'widthCm');
handleDimInput('dimH', 'heightCm');

el('weightInput').oninput = () => {
  const val = Number(el('weightInput').value);
  if (Number.isFinite(val) && val > 0) {
    state.weightG = state.unit === 'kg' ? Math.round(val * 1000) : Math.round(val);
    state.activePreset = '';
    for (const btn of document.querySelectorAll('.preset-btn')) btn.classList.remove('is-active');
    saveState();
    render();
  }
};

function setUnit(unit) {
  state.unit = unit === 'kg' ? 'kg' : 'g';
  syncInputsFromState();
  saveState();
  render();
}
el('unitG').onclick = () => setUnit('g');
el('unitKg').onclick = () => setUnit('kg');

el('chanOnline').onclick = () => { state.channel = 'online'; syncInputsFromState(); saveState(); render(); };
el('chanCounter').onclick = () => { state.channel = 'counter'; syncInputsFromState(); saveState(); render(); };
el('tariff2026').onclick = () => { state.tariff = '2026'; syncInputsFromState(); saveState(); render(); };
el('tariff2025').onclick = () => { state.tariff = '2025'; syncInputsFromState(); saveState(); render(); };

el('optMailbox').onchange = () => { state.mailboxPickup = el('optMailbox').checked; saveState(); render(); };
el('optRoll').onchange = () => { state.rollOrUnpacked = el('optRoll').checked; saveState(); render(); };
el('optCod').onchange = () => { state.cod = el('optCod').checked; saveState(); render(); };

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

el('copyBtn').onclick = async () => {
  const lang = currentLang();
  const t = messages[lang];
  const res = evaluateShipment(state);
  const rec = res.recommended;
  const dimsText = `${formatCm(res.config.dims.L, lang)}×${formatCm(res.config.dims.W, lang)}×${formatCm(res.config.dims.T, lang)} cm, ${formatWeight(res.config.weightG, state.unit, lang)}`;
  const summary = rec
    ? `Posten NO (${dimsText}) → ${t[OPTION_NAMES[rec.id]]}: ${formatNok(rec.totalOre, lang)} (${rec.tracked ? t.trackedYes : t.trackedNo})`
    : `Posten NO (${dimsText}) → ${t.heroKickerOver}`;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(summary);
      showToast(t.copyDone);
      return;
    } catch {}
  }
  showToast(t.shareFailed);
};

el('resetBtn').onclick = () => {
  const lang = currentLang();
  const t = messages[lang];
  previousSnapshot = { ...state };
  state = {
    lengthCm: 32, widthCm: 23, heightCm: 0.4, weightG: 80, unit: 'g',
    tariff: '2026', channel: 'online', mailboxPickup: false, rollOrUnpacked: false, cod: false,
    activePreset: 'a4', activeTab: state.activeTab
  };
  syncInputsFromState();
  saveState();
  render();
  showToast(t.resetDone, 4000, t.undo, () => {
    if (!previousSnapshot) return;
    state = { ...previousSnapshot };
    previousSnapshot = null;
    syncInputsFromState();
    saveState();
    render();
    showToast(messages[currentLang()].restored);
  });
};

loadSavedState();
syncInputsFromState();
setTab('calc');
translate();
