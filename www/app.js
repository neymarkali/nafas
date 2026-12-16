/* Nafas — Recovery Companion. Premium logic. */
'use strict';

const STATE_KEY = 'nafas_state_v2';
const BACKUP_KEY = 'nafas_backup_v2';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const defaultState = () => ({
  startedAt: null,
  milestones: [],
  rewardsClaimed: [],
  lastBreath: null,
  breathCount: 0,
  settings: { currency: 'IQD', dailyCig: 20, pricePerPack: 3000 }
});

let state = loadState();
let deferredInstall = null;
let breathTimer = null;
let breathPhase = 0;
let breathRemaining = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY) || localStorage.getItem(BACKUP_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed, settings: { ...defaultState().settings, ...(parsed.settings || {}) } };
  } catch (e) {
    console.error('state load failed', e);
    return defaultState();
  }
}

function saveState() {
  try {
    const json = JSON.stringify(state);
    localStorage.setItem(STATE_KEY, json);
    localStorage.setItem(BACKUP_KEY, json);
    // mirror to sessionStorage as third layer
    try { sessionStorage.setItem(BACKUP_KEY, json); } catch (_) {}
  } catch (e) { console.error('save failed', e); }
}

function daysSinceStart() {
  if (!state.startedAt) return 0;
  return Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 86400000);
}

function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = n => String(n).padStart(2, '0');
  if (d > 0) return `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}`;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

function moneySaved() {
  const s = state.settings;
  const days = Math.max(1, daysSinceStart() || 1);
  const cigsAvoided = s.dailyCig * days;
  const packs = cigsAvoided / 20;
  return Math.round(packs * s.pricePerPack);
}

function cigsAvoided() {
  const days = Math.max(0, daysSinceStart());
  return (state.settings.dailyCig * days) || 0;
}

const JOURNEY = [
  { at: 20 * 60 * 1000, title: '20 دقيقة', desc: 'ضغط الدم ومعدل ضربات القلب يبدآن بالانتعاش', icon: '⏱️' },
  { at: 8 * 3600 * 1000, title: '8 ساعات', desc: 'مستوى أول أكسيد الكربون في الدم ينخفض', icon: '🫁' },
  { at: 24 * 3600 * 1000, title: '24 ساعة', desc: 'خطر النوبة القلبية يبدأ بالانخفاض', icon: '❤️' },
  { at: 48 * 3600 * 1000, title: '48 ساعة', desc: 'نهايات الأعصاب تتعافى، حاسة التذوق والشم تحسنان', icon: '👃' },
  { at: 72 * 3600 * 1000, title: '72 ساعة', desc: 'القصبات الهوائية ترتخي، التنفس أسهل', icon: '🌬️' },
  { at: 2 * 7 * 86400 * 1000, title: '2 أسبوع', desc: 'الدورة الدموية تتحسن، المشي أسهل', icon: '🚶' },
  { at: 1 * 30 * 86400 * 1000, title: '1 شهر', desc: 'السعال وت shortness of breath تتناقص', icon: '💪' },
  { at: 3 * 30 * 86400 * 1000, title: '3 أشهر', desc: 'وظائف الرئة تتحسن حتى 30%', icon: '🫁' },
  { at: 9 * 30 * 86400 * 1000, title: '9 أشهر', desc: 'الرئات تطهر نفسها، طاقة أعلى', icon: '✨' },
  { at: 1 * 365 * 86400 * 1000, title: '1 سنة', desc: 'خطر أمراض القلب ينخفض للنصف', icon: '❤️‍🩹' },
  { at: 5 * 365 * 86400 * 1000, title: '5 سنوات', desc: 'خطر السكتة الدماغية يساوي غير المدخن', icon: '🧠' },
  { at: 10 * 365 * 86400 * 1000, title: '10 سنوات', desc: 'خطر سرطان الرئة ينخفض للنصف', icon: '🛡️' },
  { at: 15 * 365 * 86400 * 1000, title: '15 سنة', desc: 'خطر أمراض القلب يساوي غير المدخن', icon: '🏆' }
];

const REWARDS = [
  { id: 'r1', day: 1, title: 'قهوة لذيذة', cost: 5000, icon: '☕' },
  { id: 'r2', day: 3, title: 'فيلم في السينما', cost: 15000, icon: '🎬' },
  { id: 'r3', day: 7, title: 'كتاب جديد', cost: 20000, icon: '📚' },
  { id: 'r4', day: 14, title: 'وجبة في مطعم', cost: 35000, icon: '🍽️' },
  { id: 'r5', day: 30, title: 'جلسة سبا', cost: 60000, icon: '🛁' },
  { id: 'r6', day: 60, title: 'رحلة قصيرة', cost: 120000, icon: '✈️' },
  { id: 'r7', day: 90, title: 'هاتف جديد', cost: 300000, icon: '📱' },
  { id: 'r8', day: 180, title: 'إجازة', cost: 700000, icon: '🏝️' },
  { id: 'r9', day: 365, title: 'سيارة/ادخار كبير', cost: 2000000, icon: '🚗' }
];

const MILESTONES = [
  { id: 'm1', day: 1, title: 'أول 24 ساعة', emoji: '🌱' },
  { id: 'm2', day: 3, title: '3 أيام', emoji: '🌿' },
  { id: 'm3', day: 7, title: 'أسبوع', emoji: '🌳' },
  { id: 'm4', day: 14, title: 'أسبوعان', emoji: '🌸' },
  { id: 'm5', day: 30, title: 'شهر', emoji: '🏆' },
  { id: 'm6', day: 60, title: 'شهرين', emoji: '💎' },
  { id: 'm7', day: 90, title: '90 يوم', emoji: '👑' }
];

/* ---------- Tabs ---------- */
function initTabs() {
  $$('.tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}
function switchTab(name) {
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
}

/* ---------- Counter ---------- */
function startJourney() {
  if (state.startedAt) return;
  state.startedAt = new Date().toISOString();
  saveState();
  updateAll();
  burstConfetti();
}
function resetJourney() {
  if (!confirm('هل أنت متأكد من إعادة التعيين؟ (سيُحفظ نسخة احتياطية)')) return;
  // backup first
  exportBackup();
  state = defaultState();
  saveState();
  updateAll();
}

function updateCounter() {
  const el = $('#counter');
  if (!state.startedAt) {
    el.textContent = '00:00:00';
    $('#daysBadge').textContent = 'ابدأ رحلتك';
    return;
  }
  const ms = Date.now() - new Date(state.startedAt).getTime();
  el.textContent = formatDuration(ms);
  const days = daysSinceStart();
  $('#daysBadge').textContent = days === 0 ? 'اليوم الأول' : `اليوم ${days + 1}`;
}

/* ---------- Body card ---------- */
function updateBody() {
  const days = daysSinceStart();
  const stage = days < 1 ? 0 : days < 7 ? 1 : days < 30 ? 2 : days < 90 ? 3 : 4;
  const labels = ['بداية', 'تعافٍ مبكر', 'تعافٍ متوسط', 'تعافٍ متقدم', 'تعافٍ كامل'];
  const pct = Math.min(100, (days / 90) * 100);
  $('#bodyStage').textContent = labels[stage];
  $('#bodyFill').style.width = pct + '%';
  $('#bodyPct').textContent = Math.round(pct) + '%';
  // animate ring
  const ring = $('#progressRing');
  if (ring) {
    const circ = 2 * Math.PI * 52;
    ring.style.strokeDasharray = circ;
    ring.style.strokeDashoffset = circ * (1 - pct / 100);
  }
}

/* ---------- Journey timeline ---------- */
function renderJourney() {
  const list = $('#journeyList');
  if (!list) return;
  const elapsed = state.startedAt ? Date.now() - new Date(state.startedAt).getTime() : 0;
  list.innerHTML = JOURNEY.map(j => {
    const done = elapsed >= j.at;
    const cls = done ? 'done' : '';
    return `<div class="j-item ${cls}">
      <div class="j-icon">${j.icon}</div>
      <div class="j-body">
        <div class="j-title">${j.title}</div>
        <div class="j-desc">${j.desc}</div>
      </div>
      <div class="j-check">${done ? '✓' : ''}</div>
    </div>`;
  }).join('');
}

/* ---------- Rewards ---------- */
function renderRewards() {
  const grid = $('#rewardsGrid');
  if (!grid) return;
  const saved = moneySaved();
  const days = daysSinceStart();
  grid.innerHTML = REWARDS.map(r => {
    const unlocked = days >= r.day;
    const affordable = saved >= r.cost;
    const claimed = state.rewardsClaimed.includes(r.id);
    let status = 'locked';
    if (claimed) status = 'claimed';
    else if (unlocked && affordable) status = 'ready';
    else if (unlocked) status = 'unlocked';
    return `<div class="reward-card ${status}" data-id="${r.id}">
      <div class="reward-icon">${r.icon}</div>
      <div class="reward-title">${r.title}</div>
      <div class="reward-meta">${r.day} يوم · ${r.cost.toLocaleString()} د.ع</div>
      <div class="reward-status">${statusLabel(status)}</div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.reward-card.ready').forEach(c => {
    c.addEventListener('click', () => claimReward(c.dataset.id));
  });
  $('#savedMoney').textContent = saved.toLocaleString() + ' د.ع';
  $('#cigsAvoided').textContent = cigsAvoided().toLocaleString();
}
function statusLabel(s) {
  return { locked: '🔒 مقفل', unlocked: '🔓 مفتوح', ready: '🎁 جاهز', claimed: '✅ مطالب' }[s];
}
function claimReward(id) {
  if (!state.rewardsClaimed.includes(id)) {
    state.rewardsClaimed.push(id);
    saveState();
    burstConfetti();
    renderRewards();
  }
}

/* ---------- Milestones ---------- */
function renderMilestones() {
  const wrap = $('#milestones');
  if (!wrap) return;
  const days = daysSinceStart();
  wrap.innerHTML = MILESTONES.map(m => {
    const done = days >= m.day;
    return `<div class="ms ${done ? 'done' : ''}"><span class="ms-emoji">${m.emoji}</span><span class="ms-title">${m.title}</span></div>`;
  }).join('');
}

/* ---------- Breathing 60s ---------- */
const BREATH_CYCLE = [
  { phase: 'استنشق', dur: 4 },
  { phase: 'احبس', dur: 4 },
  { phase: 'ازفر', dur: 6 },
  { phase: 'استرح', dur: 2 }
];
function openBreath() {
  $('#breathModal').classList.add('open');
  breathPhase = 0;
  breathRemaining = BREATH_CYCLE[0].dur;
  updateBreathUI();
  if (breathTimer) clearInterval(breathTimer);
  breathTimer = setInterval(tickBreath, 1000);
}
function closeBreath() {
  if (breathTimer) clearInterval(breathTimer);
  breathTimer = null;
  $('#breathModal').classList.remove('open');
}
function tickBreath() {
  breathRemaining--;
  if (breathRemaining <= 0) {
    breathPhase = (breathPhase + 1) % BREATH_CYCLE.length;
    breathRemaining = BREATH_CYCLE[breathPhase].dur;
    if (breathPhase === 0) {
      state.breathCount = (state.breathCount || 0) + 1;
      state.lastBreath = new Date().toISOString();
      saveState();
    }
  }
  updateBreathUI();
}
function updateBreathUI() {
  const c = BREATH_CYCLE[breathPhase];
  $('#breathPhase').textContent = c.phase;
  $('#breathCount').textContent = breathRemaining;
  const orb = $('#breathOrb');
  if (orb) {
    const scale = c.phase === 'استنشق' ? 1.25 : c.phase === 'ازفر' ? 0.85 : 1;
    orb.style.transform = `scale(${scale})`;
  }
}

/* ---------- Backup / export / import ---------- */
function exportBackup() {
  try {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nafas-backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('تم تصدير النسخة الاحتياطية');
  } catch (e) { showToast('فشل التصدير'); }
}
function importBackup(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      state = { ...defaultState(), ...parsed, settings: { ...defaultState().settings, ...(parsed.settings || {}) } };
      saveState();
      updateAll();
      showToast('تم استيراد البيانات بنجاح');
    } catch (err) { showToast('ملف غير صالح'); }
  };
  reader.readAsText(file);
}
function showBackupCode() {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  const ta = $('#backupCode');
  if (ta) { ta.value = code; ta.select(); }
  showToast('انسخ الكود واحفظه في مكان آمن');
}
function restoreFromCode() {
  const val = ($('#backupCode').value || '').trim();
  if (!val) { showToast('الصق الكود أولاً'); return; }
  try {
    const json = decodeURIComponent(escape(atob(val)));
    const parsed = JSON.parse(json);
    state = { ...defaultState(), ...parsed, settings: { ...defaultState().settings, ...(parsed.settings || {}) } };
    saveState();
    updateAll();
    showToast('تمت الاستعادة');
  } catch (e) { showToast('كود غير صالح'); }
}

/* ---------- Confetti ---------- */
function burstConfetti() {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden';
  document.body.appendChild(wrap);
  const colors = ['#10b981','#fbbf24','#34d399','#f59e0b','#6ee7b7'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    const size = 6 + Math.random() * 8;
    p.style.cssText = `position:absolute;left:${Math.random()*100}%;top:-10px;width:${size}px;height:${size}px;background:${colors[i%colors.length]};border-radius:${Math.random()>.5?'50%':'2px'};opacity:.9;transform:rotate(${Math.random()*360}deg)`;
    wrap.appendChild(p);
    const dur = 1200 + Math.random() * 1200;
    const xDrift = (Math.random() - .5) * 200;
    p.animate([
      { transform: `translate(0,0) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${xDrift}px, ${window.innerHeight + 40}px) rotate(${Math.random()*720}deg)`, opacity: 0 }
    ], { duration: dur, easing: 'cubic-bezier(.2,.6,.3,1)' });
  }
  setTimeout(() => wrap.remove(), 2600);
}

/* ---------- Toast ---------- */
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

/* ---------- PWA install ---------- */
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  const b = $('#installBtn');
  if (b) b.hidden = false;
});
function initInstall() {
  const b = $('#installBtn');
  if (!b) return;
  b.addEventListener('click', async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    const { outcome } = await deferredInstall.userChoice;
    if (outcome === 'accepted') showToast('تم التثبيت');
    deferredInstall = null;
    b.hidden = true;
  });
}

/* ---------- Settings ---------- */
function initSettings() {
  const form = $('#settingsForm');
  if (!form) return;
  $('#dailyCig').value = state.settings.dailyCig;
  $('#pricePerPack').value = state.settings.pricePerPack;
  form.addEventListener('submit', e => {
    e.preventDefault();
    state.settings.dailyCig = +$('#dailyCig').value || 20;
    state.settings.pricePerPack = +$('#pricePerPack').value || 3000;
    saveState();
    updateAll();
    showToast('تم حفظ الإعدادات');
  });
}

/* ---------- Update all ---------- */
function updateAll() {
  updateCounter();
  updateBody();
  renderJourney();
  renderRewards();
  renderMilestones();
}

/* ---------- Init ---------- */
function init() {
  initTabs();
  initInstall();
  initSettings();

  const startBtn = $('#startBtn');
  if (startBtn) startBtn.addEventListener('click', startJourney);
  const resetBtn = $('#resetBtn');
  if (resetBtn) resetBtn.addEventListener('click', resetJourney);
  const exportBtn = $('#exportBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportBackup);
  const importInput = $('#importInput');
  if (importInput) importInput.addEventListener('change', e => { if (e.target.files[0]) importBackup(e.target.files[0]); });
  const codeBtn = $('#showCodeBtn');
  if (codeBtn) codeBtn.addEventListener('click', showBackupCode);
  const restoreBtn = $('#restoreCodeBtn');
  if (restoreBtn) restoreBtn.addEventListener('click', restoreFromCode);
  const breathBtn = $('#breathBtn');
  if (breathBtn) breathBtn.addEventListener('click', openBreath);
  const closeBreathBtn = $('#closeBreath');
  if (closeBreathBtn) closeBreathBtn.addEventListener('click', closeBreath);

  updateAll();
  setInterval(updateCounter, 1000);
  setInterval(() => { updateBody(); renderJourney(); renderRewards(); renderMilestones(); }, 60000);

  // service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
