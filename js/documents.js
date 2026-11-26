/* =========================================================
   ВОП-Helper — documents.js
   Протокол ВКК (печать, история, счётчики), консилиум, направление
   ========================================================= */

/* ---------- 29. Печать / ВКК ---------- */
window.addEventListener('afterprint', ()=>{
  document.body.classList.remove('printing-acq','printing-vkk','printing-consilium','printing-referral','printing-refgen','printing-chads-hasbled','printing-patronage');
});

function fillRuledLines(){
  const pairs=[['p-vkk-purpose','vkk-purpose'],['p-vkk-complaints','vkk-complaints'],['p-vkk-anamnesis','vkk-anamnesis'],['p-vkk-exam','vkk-exam'],['p-vkk-diagnosis','vkk-diagnosis']];
  pairs.forEach(([t,s])=>{
    const el=document.getElementById(t); const src=document.getElementById(s);
    if(el && src) el.textContent=src.value.trim();
  });
}
function setVkkToday(){
  document.getElementById('vkk-date').value = todayStr();
  saveToLocal();
}
function printVkk(){
  const v=id=>{const el=document.getElementById(id); return el ? el.value.trim() : '';};
  document.getElementById('p-vkk-protocol-num').textContent = v('vkk-protocol-num');
  document.getElementById('p-vkk-date').textContent       = v('vkk-date');
  document.getElementById('p-vkk-fio').textContent        = v('vkk-fio');
  document.getElementById('p-vkk-start').textContent      = v('vkk-start');
  document.getElementById('p-vkk-days').textContent       = v('vkk-days');
  document.getElementById('p-vkk-days-total').textContent = v('vkk-days-total');
  fillRuledLines();
  fillDoctorFields();
  saveVkkHistory();
  document.body.classList.add('printing-vkk');
  window.print();
}
function copyVkkToClipboard() {
  const v = id => document.getElementById(id).value.trim() || '—';
  const text = `
Протокол заседания ВКК № ${v('vkk-protocol-num')}
1. Дата: ${v('vkk-date')} г.
2. ФИО: ${v('vkk-fio')}
3. Цель направления: ${v('vkk-purpose')}
4. Начало случая временной нетрудоспособности: с ${v('vkk-start')} г.
5. Временная нетрудоспособность: непрерывная ${v('vkk-days')} календарных дней; суммарная за последние 12 месяцев: ${v('vkk-days-total')} календарных дней.
6. Жалобы пациента: ${v('vkk-complaints')}
7. Краткий анамнез: ${v('vkk-anamnesis')}
8. Данные осмотра: ${v('vkk-exam')}
9. Клинико-функциональный диагноз: ${v('vkk-diagnosis')}
  `.trim();
  navigator.clipboard.writeText(text).then(() => alert('Текст протокола скопирован в буфер обмена!'))
    .catch(err => alert('Не удалось скопировать: ' + err));
}
function clearVkk(){
  if(!confirm('Очистить все поля протокола? Данные будут удалены безвозвратно.')) return;
  ['vkk-protocol-num','vkk-date','vkk-fio','vkk-purpose','vkk-start','vkk-days','vkk-days-total','vkk-complaints','vkk-anamnesis','vkk-exam','vkk-diagnosis'].forEach(id=>{
    const el=document.getElementById(id); 
    if(el) {
      el.value='';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  saveToLocal();
}

/* ---------- 30. История ВКК ---------- */
const VKK_HISTORY_KEY = 'vkk_history';
function openVkkHistory() {
  renderVkkHistory();
  document.getElementById('vkk-history-modal').classList.add('active');
}
function closeVkkHistory(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('vkk-history-modal').classList.remove('active');
}
function getVkkData(){
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  return {
    protocolNum: v('vkk-protocol-num'), date: v('vkk-date'), fio: v('vkk-fio'),
    purpose: v('vkk-purpose'), start: v('vkk-start'), days: v('vkk-days'),
    daysTotal: v('vkk-days-total'), complaints: v('vkk-complaints'),
    anamnesis: v('vkk-anamnesis'), exam: v('vkk-exam'), diagnosis: v('vkk-diagnosis'),
    savedAt: new Date().toISOString()
  };
}
function saveVkkHistory(){
  const data = getVkkData();
  if(!data.fio && !data.purpose && !data.complaints) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(VKK_HISTORY_KEY) || '[]'); } catch(e) {}
  history.unshift(data);
  if(history.length > 20) history = history.slice(0, 20);
  localStorage.setItem(VKK_HISTORY_KEY, JSON.stringify(history));
}
function renderVkkHistory(){
  const list = document.getElementById('vkk-history-list');
  if(!list) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(VKK_HISTORY_KEY) || '[]'); } catch(e) {}
  
  if(history.length === 0) {
    list.innerHTML = '<p style="color:var(--muted); text-align:center;">История пуста.</p>';
    return;
  }

  list.innerHTML = history.map((item, idx) => {
    const date = item.date || '—';
    const fio = item.fio || 'Без ФИО';
    const num = item.protocolNum ? `№${item.protocolNum}` : '';
    return `<div class="history-item">
      <div class="meta"><b>${date}</b> ${num} — ${fio}</div>
      <div class="actions">
        <button class="btn btn-sm btn-primary" onclick="loadVkkHistory(${idx})">Загрузить</button>
        <button class="btn btn-sm btn-secondary" style="color:var(--red);" onclick="deleteVkkHistory(${idx})">Удалить</button>
      </div>
    </div>`;
  }).join('');
}
function loadVkkHistory(idx){
  let history = [];
  try { history = JSON.parse(localStorage.getItem(VKK_HISTORY_KEY) || '[]'); } catch(e) {}
  const item = history[idx];
  if(!item) return;
  
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val || '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  setVal('vkk-protocol-num', item.protocolNum);
  setVal('vkk-date', item.date);
  setVal('vkk-fio', item.fio);
  setVal('vkk-purpose', item.purpose);
  setVal('vkk-start', item.start);
  setVal('vkk-days', item.days);
  setVal('vkk-days-total', item.daysTotal);
  setVal('vkk-complaints', item.complaints);
  setVal('vkk-anamnesis', item.anamnesis);
  setVal('vkk-exam', item.exam);
  setVal('vkk-diagnosis', item.diagnosis);

  saveToLocal();
  closeVkkHistory();
  window.scrollTo({top: document.getElementById('vkk').offsetTop - 80, behavior:'smooth'});
  alert('Протокол загружен. Вы можете отредактировать и распечатать заново.');
}
function deleteVkkHistory(idx){
  if(!confirm('Удалить эту запись из истории?')) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(VKK_HISTORY_KEY) || '[]'); } catch(e) {}
  history.splice(idx, 1);
  localStorage.setItem(VKK_HISTORY_KEY, JSON.stringify(history));
  renderVkkHistory();
}

/* ---------- 31. Счётчик символов (ВКК / Направление / Консилиум) ---------- */
(function initCharCounters(){
  // Лимиты ≈ число линий бланка × ~65–70 символов (с запасом)
  const LIMITS = {
    // ВКК
    'vkk-purpose': 300,
    'vkk-complaints': 600,
    'vkk-anamnesis': 1200,
    'vkk-exam': 1000,
    'vkk-diagnosis': 600,
    // Направление
    'ref-inst': 90,
    'ref-diagnosis': 200,
    'ref-purpose': 130,
    'ref-b5': 120,
    'ref-b9': 120,
    'ref-b10': 260,
    'ref-b11': 250,
    'ref-b12': 260,
    'ref-r1': 130,
    'ref-r2': 140,
    'ref-anamnesis': 250,
    'ref-treatment': 200,
    'ref-hosp': 200,
    'ref-vn': 130,
    'ref-extra': 260,
    // Консилиум
    'cons-objective': 450,
    'cons-diagnosis': 260,
    'cons-treatment': 320
  };
  Object.keys(LIMITS).forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.nextElementSibling && el.nextElementSibling.classList.contains('char-counter')) return;
    const limit = LIMITS[id];
    const counter = document.createElement('span');
    counter.className = 'char-counter';
    el.insertAdjacentElement('afterend', counter);
    const update = () => {
      const len = el.value.length;
      counter.textContent = len + ' / ' + limit + ' символов';
      counter.classList.toggle('warn', len > limit * 0.85 && len <= limit);
      counter.classList.toggle('over', len > limit);
    };
    el.addEventListener('input', update);
    update();
  });
})();

/* ---------- 32. Авто-расчет дней ВКК ---------- */
(function initVkkAutoDays() {
  const elDate = document.getElementById('vkk-date');
  const elStart = document.getElementById('vkk-start');
  const elDays = document.getElementById('vkk-days');
  if (!elDate || !elStart || !elDays) return;
  function calcDays() {
    const startDate = parseDateSafe(elStart.value);
    if (!startDate) return;
    let refDate = parseDateSafe(elDate.value);
    if (!refDate) {
      const now = new Date();
      refDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    }
    if (refDate < startDate) { elDays.value = ''; return; }
    elDays.value = getDiffDays(startDate, refDate);
    saveToLocal();
  }
  elStart.addEventListener('change', calcDays);
  elDate.addEventListener('change', calcDays);
})();

/* ---------- 34. Протокол Консилиума ---------- */
function printConsilium() {
  const v = id => {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  };
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  const dateStr = v('cons-date');
  const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  if (dateStr && dateStr.includes('.')) {
    const parts = dateStr.split('.');
    set('p-cons-day', parts[0]);
    set('p-cons-month', months[parseInt(parts[1], 10) - 1] || '________');
    set('p-cons-year', parts[2]);
  } else {
    set('p-cons-day', '___');
    set('p-cons-month', '________');
    set('p-cons-year', '____');
  }

  set('p-cons-city', v('cons-city') || 'г. Калинковичи');

  const docText = v('cons-doctor-input') || (typeof getCurrentDoctor === 'function' ? getCurrentDoctor() : '');
  set('p-cons-doctor-top', docText);
  const shortName = docText.includes(' ') && typeof getShortDoctorName === 'function'
    ? getShortDoctorName(docText) : docText;
  set('p-cons-doctor-bottom', shortName);

  const pFio = v('cons-patient-fio');
  const pAge = v('cons-patient-age');
  let examText = pFio;
  if (pFio && pAge) {
    examText += ', ' + pAge + ' ' + (typeof getAgeString === 'function' ? getAgeString(+pAge) : 'лет');
  }
  set('p-cons-exam', examText);

  // Временно показать для измерения ширины
  const printView = document.getElementById('consilium-print-view');
  let prevCss = '';
  if (printView) {
    prevCss = printView.getAttribute('style') || '';
    printView.style.cssText = 'display:block!important;position:absolute;left:-10000px;top:0;width:210mm;visibility:hidden;';
  }

  fillBlankLines('cons-objective', v('cons-objective'));
  fillBlankLines('cons-diagnosis', v('cons-diagnosis'));
  fillBlankLines('cons-treatment', v('cons-treatment'));
  // состав оставляем пустым (заполняется от руки)

  if (printView) printView.setAttribute('style', prevCss);

  if (typeof saveConsHistory === 'function') saveConsHistory();
  document.body.classList.add('printing-consilium');
  window.print();
}


function clearConsilium() {
  if(!confirm('Очистить все поля протокола консилиума?')) return;
  ['cons-date', 'cons-patient-fio', 'cons-patient-age', 'cons-objective', 'cons-diagnosis', 'cons-treatment'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });
  saveToLocal();
}

/* ---------- 35. Направление ---------- */
function printReferral() {
  const v = id => {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  };
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  const docEl = document.getElementById('ref-doc');
  if (docEl && !docEl.value.trim() && typeof getCurrentDoctor === 'function') {
    docEl.value = getCurrentDoctor();
  }

  set('p-ref-to-phrase', v('ref-to-phrase') || 'на консультацию');
  set('p-ref-to-org', v('ref-to-org') || 'ГОККД');
  set('p-ref-to-specialist', v('ref-to-specialist') || 'кардиологу, кардиохирургу');
  set('p-ref-fio', v('ref-fio'));
  set('p-ref-age', v('ref-age'));
  set('p-ref-address', v('ref-address'));
  set('p-ref-date', v('ref-date'));
  set('p-ref-doc', v('ref-doc') || (typeof getCurrentDoctor === 'function' ? getCurrentDoctor() : ''));
  set('p-ref-head', v('ref-head'));

  // Временно показать print-view с шириной А4 для измерения
  const printView = document.getElementById('referral-print-view');
  let prevCss = '';
  if (printView) {
    prevCss = printView.getAttribute('style') || '';
    printView.style.cssText = 'display:block!important;position:absolute;left:-10000px;top:0;width:210mm;visibility:hidden;';
  }

  const fields = {
    inst: v('ref-inst') || 'УЗ «Калинковичская ЦРБ», филиал «Районная поликлиника»',
    diagnosis: v('ref-diagnosis'),
    purpose: v('ref-purpose'),
    b1: v('ref-b1'), b2: v('ref-b2'), b3: v('ref-b3'), b4: v('ref-b4'),
    b5: v('ref-b5'), b6: v('ref-b6'), b7: v('ref-b7'), b8: v('ref-b8'),
    b9: v('ref-b9'), b10: v('ref-b10'), b11: v('ref-b11'), b12: v('ref-b12'),
    r1: v('ref-r1'), r2: v('ref-r2'),
    anamnesis: v('ref-anamnesis'), treatment: v('ref-treatment'),
    hosp: v('ref-hosp'), vn: v('ref-vn'), extra: v('ref-extra')
  };

  Object.keys(fields).forEach(key => fillBlankLines(key, fields[key]));

  if (printView) printView.setAttribute('style', prevCss);

  if (typeof saveRefHistory === 'function') saveRefHistory();
  document.body.classList.add('printing-referral');
  window.print();
}

function estimateTextWidth(text, ctx) {
  return ctx.measureText(String(text || '')).width;
}

/** Разбить текст по реальной ширине линии (canvas measureText) */
function fillBlankLines(key, text) {
  const nodes = Array.from(document.querySelectorAll('[data-line="' + key + '"]'))
    .sort((a, b) => (+a.dataset.idx) - (+b.dataset.idx));
  if (!nodes.length) return;

  // очистить
  nodes.forEach(n => { n.textContent = ''; });

  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return;

  const first = nodes[0];
  const isRefgen = !!(first.closest && first.closest('.refgen-page'));
  const isCons = !!(first.closest && first.closest('.cons-page'));
  const isRef = !!(first.closest && first.closest('.ref-page'));

  // Шрифт измерения = шрифт печати (иначе текст вылезает за край)
  let fontSize = '10pt';
  if (isRefgen) fontSize = '9pt';
  else if (isCons || isRef) fontSize = '11pt';
  const font = fontSize + ' "Times New Roman", Times, serif';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = font;

  // Полезная ширина контента (A4 210mm − поля)
  // refgen A5: ~520px; cons/ref A4 с padding 15mm: ~640px
  let FULL = 640;
  if (isRefgen) FULL = 500;
  else if (isCons || isRef) FULL = 620;

  const widths = nodes.map((n) => {
    let w = n.getBoundingClientRect().width;
    if (w < 30) {
      if (
        n.classList.contains('ref-empty-line') ||
        n.classList.contains('refgen-empty') ||
        n.classList.contains('cons-empty')
      ) {
        w = FULL;
      } else {
        const parent = n.parentElement;
        const lab = parent && (
          parent.querySelector('.ref-lab') ||
          parent.querySelector('.refgen-lab') ||
          parent.querySelector('.cons-lab') ||
          parent.querySelector('.cons-lbl')
        );
        let labW = 0;
        if (lab) {
          labW = lab.getBoundingClientRect().width || ctx.measureText(lab.textContent || '').width;
        }
        w = FULL - labW - 8;
      }
    }
    // Небольшой запас справа (~4%), чтобы не вылезало за линию
    return Math.max(40, Math.floor(w * 0.96));
  });

  const words = raw.split(' ');
  let wordIdx = 0;
  nodes.forEach((node, li) => {
    const maxW = widths[li];
    let line = '';
    while (wordIdx < words.length) {
      const test = line ? line + ' ' + words[wordIdx] : words[wordIdx];
      if (ctx.measureText(test).width <= maxW) {
        line = test;
        wordIdx++;
      } else {
        if (!line) {
          line = words[wordIdx];
          wordIdx++;
        }
        break;
      }
    }
    node.textContent = line;
  });
  // Остаток — в последнюю строку (лучше чуть длиннее, чем потерять текст)
  if (wordIdx < words.length) {
    const last = nodes[nodes.length - 1];
    const extra = words.slice(wordIdx).join(' ');
    last.textContent = (last.textContent ? last.textContent + ' ' : '') + extra;
  }
}



function clearReferral() {
  if (!confirm('Очистить все поля направления?')) return;
  const fields = [
    'ref-to-phrase','ref-to-org','ref-to-specialist','ref-date','ref-fio','ref-age','ref-address',
    'ref-diagnosis','ref-purpose',
    'ref-b1','ref-b2','ref-b3','ref-b4','ref-b5','ref-b6','ref-b7','ref-b8','ref-b9','ref-b10','ref-b11','ref-b12',
    'ref-r1','ref-r2','ref-anamnesis','ref-treatment','ref-hosp','ref-vn','ref-extra','ref-doc','ref-head'
  ];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === 'ref-to-phrase') el.value = 'на консультацию';
      else if (id === 'ref-to-org') el.value = 'ГОККД';
      else if (id === 'ref-to-specialist') el.value = 'кардиологу, кардиохирургу';
      else el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  saveToLocal();
}

/* ---------- 36. История направления ---------- */
const REF_HISTORY_KEY = 'ref_history';
function getRefData() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  return {
    toPhrase: v('ref-to-phrase'), toOrg: v('ref-to-org'), toSpecialist: v('ref-to-specialist'),
    inst: v('ref-inst'), date: v('ref-date'), fio: v('ref-fio'), age: v('ref-age'),
    address: v('ref-address'), diagnosis: v('ref-diagnosis'), purpose: v('ref-purpose'),
    b1: v('ref-b1'), b2: v('ref-b2'), b3: v('ref-b3'), b4: v('ref-b4'), b5: v('ref-b5'),
    b6: v('ref-b6'), b7: v('ref-b7'), b8: v('ref-b8'), b9: v('ref-b9'), b10: v('ref-b10'),
    b11: v('ref-b11'), b12: v('ref-b12'),
    r1: v('ref-r1'), r2: v('ref-r2'), anamnesis: v('ref-anamnesis'), treatment: v('ref-treatment'),
    hosp: v('ref-hosp'), vn: v('ref-vn'), extra: v('ref-extra'), doc: v('ref-doc'), head: v('ref-head'),
    savedAt: new Date().toISOString()
  };
}
function saveRefHistory() {
  const data = getRefData();
  if (!data.fio && !data.diagnosis && !data.purpose) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(REF_HISTORY_KEY) || '[]'); } catch (e) {}
  history.unshift(data);
  if (history.length > 20) history = history.slice(0, 20);
  localStorage.setItem(REF_HISTORY_KEY, JSON.stringify(history));
}
function openRefHistory() {
  renderRefHistory();
  const m = document.getElementById('ref-history-modal');
  if (m) m.classList.add('active');
}
function closeRefHistory(e) {
  if (e && e.target !== e.currentTarget) return;
  const m = document.getElementById('ref-history-modal');
  if (m) m.classList.remove('active');
}
function renderRefHistory() {
  const list = document.getElementById('ref-history-list');
  if (!list) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(REF_HISTORY_KEY) || '[]'); } catch (e) {}
  if (history.length === 0) {
    list.innerHTML = '<p style="color:var(--muted); text-align:center;">История пуста.</p>';
    return;
  }
  list.innerHTML = history.map((item, idx) => {
    const date = item.date || '—';
    const fio = item.fio || 'Без ФИО';
    const org = item.toOrg || '';
    return `<div class="history-item">
      <div class="meta"><b>${date}</b> — ${fio}${org ? ' → ' + org : ''}</div>
      <div class="actions">
        <button class="btn btn-sm btn-primary" onclick="loadRefHistory(${idx})">Загрузить</button>
        <button class="btn btn-sm btn-secondary" style="color:var(--red);" onclick="deleteRefHistory(${idx})">Удалить</button>
      </div>
    </div>`;
  }).join('');
}
function loadRefHistory(idx) {
  let history = [];
  try { history = JSON.parse(localStorage.getItem(REF_HISTORY_KEY) || '[]'); } catch (e) {}
  const item = history[idx];
  if (!item) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val || '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  setVal('ref-to-phrase', item.toPhrase);
  setVal('ref-to-org', item.toOrg);
  setVal('ref-to-specialist', item.toSpecialist);
  setVal('ref-inst', item.inst);
  setVal('ref-date', item.date);
  setVal('ref-fio', item.fio);
  setVal('ref-age', item.age);
  setVal('ref-address', item.address);
  setVal('ref-diagnosis', item.diagnosis);
  setVal('ref-purpose', item.purpose);
  for (let i = 1; i <= 12; i++) setVal('ref-b' + i, item['b' + i]);
  setVal('ref-r1', item.r1);
  setVal('ref-r2', item.r2);
  setVal('ref-anamnesis', item.anamnesis);
  setVal('ref-treatment', item.treatment);
  setVal('ref-hosp', item.hosp);
  setVal('ref-vn', item.vn);
  setVal('ref-extra', item.extra);
  setVal('ref-doc', item.doc);
  setVal('ref-head', item.head);
  saveToLocal();
  closeRefHistory();
  alert('Направление загружено. Можно отредактировать и распечатать.');
}
function deleteRefHistory(idx) {
  if (!confirm('Удалить эту запись из истории?')) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(REF_HISTORY_KEY) || '[]'); } catch (e) {}
  history.splice(idx, 1);
  localStorage.setItem(REF_HISTORY_KEY, JSON.stringify(history));
  renderRefHistory();
}

/* ---------- 37. История консилиума ---------- */
const CONS_HISTORY_KEY = 'cons_history';
function getConsData() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  return {
    date: v('cons-date'), city: v('cons-city'), doctor: v('cons-doctor-input'),
    fio: v('cons-patient-fio'), age: v('cons-patient-age'),
    objective: v('cons-objective'), diagnosis: v('cons-diagnosis'), treatment: v('cons-treatment'),
    savedAt: new Date().toISOString()
  };
}
function saveConsHistory() {
  const data = getConsData();
  if (!data.fio && !data.diagnosis && !data.objective) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(CONS_HISTORY_KEY) || '[]'); } catch (e) {}
  history.unshift(data);
  if (history.length > 20) history = history.slice(0, 20);
  localStorage.setItem(CONS_HISTORY_KEY, JSON.stringify(history));
}
function openConsHistory() {
  renderConsHistory();
  const m = document.getElementById('cons-history-modal');
  if (m) m.classList.add('active');
}
function closeConsHistory(e) {
  if (e && e.target !== e.currentTarget) return;
  const m = document.getElementById('cons-history-modal');
  if (m) m.classList.remove('active');
}
function renderConsHistory() {
  const list = document.getElementById('cons-history-list');
  if (!list) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(CONS_HISTORY_KEY) || '[]'); } catch (e) {}
  if (history.length === 0) {
    list.innerHTML = '<p style="color:var(--muted); text-align:center;">История пуста.</p>';
    return;
  }
  list.innerHTML = history.map((item, idx) => {
    const date = item.date || '—';
    const fio = item.fio || 'Без ФИО';
    return `<div class="history-item">
      <div class="meta"><b>${date}</b> — ${fio}</div>
      <div class="actions">
        <button class="btn btn-sm btn-primary" onclick="loadConsHistory(${idx})">Загрузить</button>
        <button class="btn btn-sm btn-secondary" style="color:var(--red);" onclick="deleteConsHistory(${idx})">Удалить</button>
      </div>
    </div>`;
  }).join('');
}
function loadConsHistory(idx) {
  let history = [];
  try { history = JSON.parse(localStorage.getItem(CONS_HISTORY_KEY) || '[]'); } catch (e) {}
  const item = history[idx];
  if (!item) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val || '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };
  setVal('cons-date', item.date);
  setVal('cons-city', item.city);
  setVal('cons-doctor-input', item.doctor);
  setVal('cons-patient-fio', item.fio);
  setVal('cons-patient-age', item.age);
  setVal('cons-objective', item.objective);
  setVal('cons-diagnosis', item.diagnosis);
  setVal('cons-treatment', item.treatment);
  saveToLocal();
  closeConsHistory();
  alert('Протокол консилиума загружен.');
}
function deleteConsHistory(idx) {
  if (!confirm('Удалить эту запись из истории?')) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(CONS_HISTORY_KEY) || '[]'); } catch (e) {}
  history.splice(idx, 1);
  localStorage.setItem(CONS_HISTORY_KEY, JSON.stringify(history));
  renderConsHistory();
}


/* ---------- 40. Направление общее (А5) ---------- */
function printRefGeneral() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };

  const docEl = document.getElementById('rg-doc');
  if (docEl && !docEl.value.trim() && typeof getCurrentDoctor === 'function') {
    const full = getCurrentDoctor();
    docEl.value = (typeof getShortDoctorName === 'function' ? getShortDoctorName(full) : full);
  }

  const printView = document.getElementById('refgen-print-view');
  let prevCss = '';
  if (printView) {
    prevCss = printView.getAttribute('style') || '';
    printView.style.cssText = 'display:block!important;position:absolute;left:-10000px;top:0;width:297mm;visibility:hidden;';
  }

  fillBlankLines('rg-to', v('rg-doctor-to'));
  fillBlankLines('rg-fio', v('rg-fio'));
  // Учреждение — весь текст на нижней строке (вместе с «УЗ»)
  const instText = v('rg-inst') || 'УЗ «Калинковичская ЦРБ», филиал «Районная поликлиника»';
  const instNodes = Array.from(document.querySelectorAll('[data-line="rg-inst"]'))
    .sort((a, b) => (+a.dataset.idx) - (+b.dataset.idx));
  instNodes.forEach(n => { n.textContent = ''; });
  if (instNodes[1]) instNodes[1].textContent = instText;
  else if (instNodes[0]) instNodes[0].textContent = instText;
  fillBlankLines('rg-diagnosis', v('rg-diagnosis'));
  fillBlankLines('rg-anamnesis', v('rg-anamnesis'));
  fillBlankLines('rg-clinical', v('rg-clinical'));
  fillBlankLines('rg-xray', v('rg-xray'));
  fillBlankLines('rg-lab', v('rg-lab'));

  // Причины — подчёркивание выбранных
  ['a','b','c'].forEach(k => {
    const el = document.getElementById('p-rg-reason-' + k);
    const cb = document.getElementById('rg-reason-' + k);
    if (el) el.classList.toggle('underlined', !!(cb && cb.checked));
  });

  const docVal = v('rg-doc');
  let docPrint = docVal;
  if (!docPrint && typeof getCurrentDoctor === 'function') {
    const full = getCurrentDoctor();
    docPrint = (typeof getShortDoctorName === 'function' ? getShortDoctorName(full) : full);
  }
  set('p-rg-doc', docPrint);
  set('p-rg-chief', v('rg-chief'));

  const dateStr = v('rg-date');
  const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  if (dateStr && dateStr.includes('.')) {
    const parts = dateStr.split('.');
    set('p-rg-day', parts[0] || '____');
    set('p-rg-month', months[parseInt(parts[1], 10) - 1] || '____________');
    set('p-rg-year', parts[2] || '20__');
  } else {
    set('p-rg-day', '____');
    set('p-rg-month', '____________');
    set('p-rg-year', '20__');
  }

  if (printView) printView.setAttribute('style', prevCss);

  if (typeof saveRgHistory === 'function') saveRgHistory();

  // А4 landscape — бланк А5 занимает левую половину листа
  let pageStyle = document.getElementById('refgen-page-style');
  if (!pageStyle) {
    pageStyle = document.createElement('style');
    pageStyle.id = 'refgen-page-style';
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = '@page { size: A4 landscape; margin: 0; }';

  document.body.classList.add('printing-refgen');
  window.print();

  // вернуть @page после печати
  window.addEventListener('afterprint', function _rg() {
    if (pageStyle) pageStyle.textContent = '';
    document.body.classList.remove('printing-refgen');
    window.removeEventListener('afterprint', _rg);
  });
}

function clearRefGeneral() {
  if (!confirm('Очистить все поля направления?')) return;
  ['rg-doctor-to','rg-fio','rg-diagnosis','rg-anamnesis','rg-clinical','rg-xray','rg-lab','rg-doc','rg-chief','rg-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  const inst = document.getElementById('rg-inst');
  if (inst) inst.value = 'УЗ «Калинковичская ЦРБ», филиал «Районная поликлиника»';
  ['rg-reason-a','rg-reason-b','rg-reason-c'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.checked = false;
  });
  if (typeof saveToLocal === 'function') saveToLocal();
}

const RG_HISTORY_KEY = 'ref_general_history';
function getRgData() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const c = id => { const el = document.getElementById(id); return el ? !!el.checked : false; };
  return {
    doctorTo: v('rg-doctor-to'), fio: v('rg-fio'), inst: v('rg-inst'),
    diagnosis: v('rg-diagnosis'), anamnesis: v('rg-anamnesis'), clinical: v('rg-clinical'),
    xray: v('rg-xray'), lab: v('rg-lab'),
    reasonA: c('rg-reason-a'), reasonB: c('rg-reason-b'), reasonC: c('rg-reason-c'),
    doc: v('rg-doc'), chief: v('rg-chief'), date: v('rg-date'),
    savedAt: new Date().toISOString()
  };
}
function saveRgHistory() {
  const data = getRgData();
  if (!data.fio && !data.diagnosis && !data.doctorTo) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(RG_HISTORY_KEY) || '[]'); } catch (e) {}
  history.unshift(data);
  if (history.length > 30) history = history.slice(0, 30);
  localStorage.setItem(RG_HISTORY_KEY, JSON.stringify(history));
}
function openRgHistory() {
  renderRgHistory();
  const modal = document.getElementById('rg-history-modal');
  if (modal) modal.classList.add('active');
}
function closeRgHistory(e) {
  if (e && e.target !== e.currentTarget) return;
  const modal = document.getElementById('rg-history-modal');
  if (modal) modal.classList.remove('active');
}
function renderRgHistory() {
  const list = document.getElementById('rg-history-list');
  if (!list) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(RG_HISTORY_KEY) || '[]'); } catch (e) {}
  if (!history.length) {
    list.innerHTML = '<p style="color:var(--muted);text-align:center;">История пуста</p>';
    return;
  }
  list.innerHTML = history.map((item, idx) => {
    const date = item.date || '—';
    const fio = item.fio || 'Без ФИО';
    const to = item.doctorTo || '';
    return `<div class="history-item">
      <div class="meta"><b>${date}</b> — ${fio}${to ? ' → ' + to : ''}</div>
      <div class="actions">
        <button class="btn btn-sm btn-primary" onclick="loadRgHistory(${idx})">Загрузить</button>
        <button class="btn btn-sm btn-secondary" style="color:var(--red);" onclick="deleteRgHistory(${idx})">Удалить</button>
      </div>
    </div>`;
  }).join('');
}
function loadRgHistory(idx) {
  let history = [];
  try { history = JSON.parse(localStorage.getItem(RG_HISTORY_KEY) || '[]'); } catch (e) {}
  const item = history[idx];
  if (!item) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!val;
    else { el.value = val || ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  setVal('rg-doctor-to', item.doctorTo);
  setVal('rg-fio', item.fio);
  setVal('rg-inst', item.inst);
  setVal('rg-diagnosis', item.diagnosis);
  setVal('rg-anamnesis', item.anamnesis);
  setVal('rg-clinical', item.clinical);
  setVal('rg-xray', item.xray);
  setVal('rg-lab', item.lab);
  setVal('rg-reason-a', item.reasonA);
  setVal('rg-reason-b', item.reasonB);
  setVal('rg-reason-c', item.reasonC);
  setVal('rg-doc', item.doc);
  setVal('rg-chief', item.chief);
  setVal('rg-date', item.date);
  if (typeof saveToLocal === 'function') saveToLocal();
  closeRgHistory();
  alert('Направление общее загружено.');
}
function deleteRgHistory(idx) {
  if (!confirm('Удалить эту запись из истории?')) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(RG_HISTORY_KEY) || '[]'); } catch (e) {}
  history.splice(idx, 1);
  localStorage.setItem(RG_HISTORY_KEY, JSON.stringify(history));
  renderRgHistory();
}

/* ---------- Протокол патронажа лица старше 80 лет ---------- */
function printPatronage() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };

  const docEl = document.getElementById('pat-doctor');
  if (docEl && !docEl.value.trim() && typeof getCurrentDoctor === 'function') {
    const full = getCurrentDoctor();
    docEl.value = (typeof getShortDoctorName === 'function' ? getShortDoctorName(full) : full);
  }

  set('p-pat-fio', v('pat-fio'));
  set('p-pat-birth', v('pat-birth'));
  set('p-pat-address', v('pat-address'));
  set('p-pat-period-from', v('pat-period-from'));
  set('p-pat-period-to', v('pat-period-to'));
  set('p-pat-care-from', v('pat-care-from'));
  set('p-pat-care-to', v('pat-care-to'));
  set('p-pat-help-from', v('pat-help-from'));
  set('p-pat-help-to', v('pat-help-to'));
  set('p-pat-self-1', v('pat-self-1'));
  set('p-pat-self-2', v('pat-self-2'));
  set('p-pat-move-21', v('pat-move-21'));
  set('p-pat-move-21b', v('pat-move-21b'));
  set('p-pat-move-21c', v('pat-move-21c'));
  set('p-pat-move-22', v('pat-move-22'));
  set('p-pat-move-23', v('pat-move-23'));
  set('p-pat-orient-31', v('pat-orient-31'));
  set('p-pat-orient-32', v('pat-orient-32'));
  set('p-pat-comm-41', v('pat-comm-41'));
  set('p-pat-comm-42', v('pat-comm-42'));
  set('p-pat-beh-51', v('pat-beh-51'));
  set('p-pat-beh-52', v('pat-beh-52'));
  set('p-pat-beh-53a', v('pat-beh-53a'));
  set('p-pat-beh-53b', v('pat-beh-53b'));
  set('p-pat-beh-54', v('pat-beh-54'));
  set('p-pat-beh-55', v('pat-beh-55'));
  set('p-pat-doctor', v('pat-doctor') || (typeof getShortDoctorName === 'function' && typeof getCurrentDoctor === 'function' ? getShortDoctorName(getCurrentDoctor()) : ''));

  if (typeof savePatHistory === 'function') savePatHistory();

  let pageStyle = document.getElementById('pat-page-style');
  if (!pageStyle) {
    pageStyle = document.createElement('style');
    pageStyle.id = 'pat-page-style';
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = '@page { size: A4 portrait; margin: 0; }';

  document.body.classList.add('printing-patronage');
  window.print();

  window.addEventListener('afterprint', function _pat() {
    if (pageStyle) pageStyle.textContent = '';
    document.body.classList.remove('printing-patronage');
    window.removeEventListener('afterprint', _pat);
  });
}

function clearPatronage() {
  if (!confirm('Очистить все поля протокола патронажа?')) return;
  const ids = [
    'pat-fio','pat-birth','pat-address','pat-period-from','pat-period-to',
    'pat-care-from','pat-care-to','pat-help-from','pat-help-to',
    'pat-self-1','pat-self-2',
    'pat-move-21','pat-move-21b','pat-move-21c','pat-move-22','pat-move-23',
    'pat-orient-31','pat-orient-32','pat-comm-41','pat-comm-42',
    'pat-beh-51','pat-beh-52','pat-beh-53a','pat-beh-53b','pat-beh-54','pat-beh-55',
    'pat-doctor'
  ];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  if (typeof saveToLocal === 'function') saveToLocal();
}

const PAT_HISTORY_KEY = 'patronage_history';
function getPatData() {
  const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  return {
    fio: v('pat-fio'), birth: v('pat-birth'), address: v('pat-address'),
    periodFrom: v('pat-period-from'), periodTo: v('pat-period-to'),
    careFrom: v('pat-care-from'), careTo: v('pat-care-to'),
    helpFrom: v('pat-help-from'), helpTo: v('pat-help-to'),
    self1: v('pat-self-1'), self2: v('pat-self-2'),
    move21: v('pat-move-21'), move21b: v('pat-move-21b'), move21c: v('pat-move-21c'),
    move22: v('pat-move-22'), move23: v('pat-move-23'),
    orient31: v('pat-orient-31'), orient32: v('pat-orient-32'),
    comm41: v('pat-comm-41'), comm42: v('pat-comm-42'),
    beh51: v('pat-beh-51'), beh52: v('pat-beh-52'),
    beh53a: v('pat-beh-53a'), beh53b: v('pat-beh-53b'),
    beh54: v('pat-beh-54'), beh55: v('pat-beh-55'),
    doctor: v('pat-doctor'),
    savedAt: new Date().toISOString()
  };
}
function savePatHistory() {
  const data = getPatData();
  if (!data.fio && !data.address) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(PAT_HISTORY_KEY) || '[]'); } catch (e) {}
  history.unshift(data);
  if (history.length > 20) history = history.slice(0, 20);
  localStorage.setItem(PAT_HISTORY_KEY, JSON.stringify(history));
}
function openPatHistory() {
  renderPatHistory();
  const m = document.getElementById('pat-history-modal');
  if (m) m.classList.add('active');
}
function closePatHistory(e) {
  if (e && e.target !== e.currentTarget) return;
  const m = document.getElementById('pat-history-modal');
  if (m) m.classList.remove('active');
}
function renderPatHistory() {
  const list = document.getElementById('pat-history-list');
  if (!list) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(PAT_HISTORY_KEY) || '[]'); } catch (e) {}
  if (!history.length) {
    list.innerHTML = '<p style="color:var(--muted);text-align:center;padding:20px;">История пуста</p>';
    return;
  }
  list.innerHTML = history.map((item, idx) => {
    const date = item.savedAt ? new Date(item.savedAt).toLocaleString('ru-RU') : '';
    return `<div class="history-item" style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong>${item.fio || 'Без ФИО'}</strong>
        <span style="font-size:12px;color:var(--muted);">${date}</span>
      </div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:8px;">${item.address || ''}</div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-sm btn-primary" onclick="loadPatHistory(${idx})">Загрузить</button>
        <button class="btn btn-sm btn-secondary" style="color:var(--red);" onclick="deletePatHistory(${idx})">Удалить</button>
      </div>
    </div>`;
  }).join('');
}
function loadPatHistory(idx) {
  let history = [];
  try { history = JSON.parse(localStorage.getItem(PAT_HISTORY_KEY) || '[]'); } catch (e) {}
  const item = history[idx];
  if (!item) return;
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) { el.value = val || ''; el.dispatchEvent(new Event('input', { bubbles: true })); } };
  setVal('pat-fio', item.fio);
  setVal('pat-birth', item.birth);
  setVal('pat-address', item.address);
  setVal('pat-period-from', item.periodFrom);
  setVal('pat-period-to', item.periodTo);
  setVal('pat-care-from', item.careFrom);
  setVal('pat-care-to', item.careTo);
  setVal('pat-help-from', item.helpFrom);
  setVal('pat-help-to', item.helpTo);
  setVal('pat-self-1', item.self1);
  setVal('pat-self-2', item.self2);
  setVal('pat-move-21', item.move21);
  setVal('pat-move-21b', item.move21b);
  setVal('pat-move-21c', item.move21c);
  setVal('pat-move-22', item.move22);
  setVal('pat-move-23', item.move23);
  setVal('pat-orient-31', item.orient31);
  setVal('pat-orient-32', item.orient32);
  setVal('pat-comm-41', item.comm41);
  setVal('pat-comm-42', item.comm42);
  setVal('pat-beh-51', item.beh51);
  setVal('pat-beh-52', item.beh52);
  setVal('pat-beh-53a', item.beh53a);
  setVal('pat-beh-53b', item.beh53b);
  setVal('pat-beh-54', item.beh54);
  setVal('pat-beh-55', item.beh55);
  setVal('pat-doctor', item.doctor);
  closePatHistory();
  if (typeof saveToLocal === 'function') saveToLocal();
}
function deletePatHistory(idx) {
  if (!confirm('Удалить эту запись?')) return;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(PAT_HISTORY_KEY) || '[]'); } catch (e) {}
  history.splice(idx, 1);
  localStorage.setItem(PAT_HISTORY_KEY, JSON.stringify(history));
  renderPatHistory();
}
