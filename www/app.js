/* Nafas app logic */
(function () {
  'use strict';

  const STORAGE_KEY = 'nafas_state_v2';
  const BACKUP_KEY = 'nafas_backup_v2';

  const defaultState = {
    quitTime: null,
    cigPerDay: 20,
    packPrice: 25,
    cigPerPack: 20,
    currency: 'ريال',
    rewards: [
      { id: 1, name: 'وجبة فاخرة', cost: 50, claimed: false, icon: '🍽️' },
      { id: 2, name: 'رحلة قصيرة', cost: 200, claimed: false, icon: '✈️' },
      { id: 3, name: 'هاتف جديد', cost: 1000, claimed: false, icon: '📱' }
    ],
    nextRewardId: 4,
    version: 2
  };

  const milestones = [
    { t: 0, icon: '🌱', title: 'البداية', desc: 'لقد اتخذت القرار. كل دقيقة تُحسب.' },
    { t: 20, icon: '❤️', title: '20 دقيقة', desc: 'ينخفض ضغط الدم ومعدل ضربات القلب إلى مستويات طبيعية.' },
    { t: 8 * 60, icon: '🫁', title: '8 ساعات', desc: 'مستوى أول أكسيد الكربون في الدم يعود إلى طبيعية.' },
    { t: 24 * 60, icon: '🫀', title: '24 ساعة', desc: 'خطر النوبة القلبية يبدأ في الانخفاض.' },
    { t: 48 * 60, icon: '👃', title: '48 ساعة', desc: ' terminations عصبية تتجدد؛ تحسّن حاسة الشم والذوق.' },
    { t: 72 * 60, icon: '🌬️', title: '72 ساعة', desc: 'القصبات الهوائية ترتخي؛ سعة الرئتين تزداد.' },
    { t: 14 * 24 * 60, icon: '🚶', title: '2-3 أسابيع', desc: 'الدورة الدموية تتحسن؛ المشي يصبح أسهل.' },
    { t: 30 * 24 * 60, icon: '😮‍💨', title: '1 شهر', desc: 'السعال وضيق التنفس يتناقصان.' },
    { t: 365 * 24 * 60, icon: '🛡️', title: '1 سنة', desc: 'خطر أمراض القلب ينخفض إلى النصف.' },
    { t: 5 * 365 * 24 * 60, icon: '🧠', title: '5 سنوات', desc: 'خطر السكتة الدماغية يساوي غير المدخن.' },
    { t: 10 * 365 * 24 * 60, icon: '🫁', title: '10 سنوات', desc: 'خطر سرطان الرئة ينخفض إلى النصف.' },
    { t: 15 * 365 * 24 * 60, icon: '🏆', title: '15 سنة', desc: 'خطر أمراض القلب يساوي غير المدخن.' }
  ];

  const tips = [
    'شرب الماء يساعد على طرد النيكوتين من الجسم.',
    'امضغ العلكة sans sucre عند الرغبة في التدخين.',
    'تجنب محفزات التدخين مثل القهوة في الأيام الأولى.',
    'المشي 10 دقائق يقلل الرغبة في التدخين.',
    'أعلم أصدقاءك بقرارك للحصول على الدعم.',
    'الرغبة في التدخين تستمر 3-5 دقائق فقط.'
  ];

  const rewardIcons = ['🎯', '☕', '🎬', '📚', '.RUN', '🎵', '🎮', '🌅', 'Cake'.replace('Cake', '🍰')];

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed);
      }
      const bak = localStorage.getItem(BACKUP_KEY);
      if (bak) {
        const parsed = JSON.parse(bak);
        return Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed);
      }
    } catch (e) {
      console.warn('loadState error', e);
    }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    try {
      const json = JSON.stringify(state);
      localStorage.setItem(STORAGE_KEY, json);
      localStorage.setItem(BACKUP_KEY, json);
    } catch (e) {
      console.warn('saveState error', e);
      toast('تعذر الحفظ: ' + e.message);
    }
  }

  function $(id) { return document.getElementById(id); }
  function formatDT(ts) {
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function elapsedMs() {
    if (!state.quitTime) return 0;
    return Math.max(0, Date.now() - state.quitTime);
  }
  function formatDuration(ms) {
    if (ms <= 0) return '0';
    const totalSec = Math.floor(ms / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    if (d > 0) return `${d} يوم ${h} ساعة`;
    if (h > 0) return `${h} ساعة ${m} دقيقة`;
    return `${m} دقيقة`;
  }
  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  }

  let lastSec = -1;
  function updateCounter() {
    const ms = elapsedMs();
    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    const els = { cDays: days, cHours: hours, cMins: mins, cSecs: secs };
    Object.keys(els).forEach(k => {
      const el = $(k);
      if (el && el.textContent !== String(els[k])) {
        el.textContent = els[k];
        el.parentElement.classList.add('pulse');
        setTimeout(() => el.parentElement.classList.remove('pulse'), 400);
      }
    });

    const ringTime = $('ringTime');
    if (ringTime) ringTime.textContent = `${String(days).padStart(2, '0')}:${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

    const headerDays = $('headerDays');
    if (headerDays) headerDays.textContent = days + ' يوم';

    const minsElapsed = ms / 60000;
    let idx = 0;
    for (let i = 0; i < milestones.length; i++) {
      if (minsElapsed >= milestones[i].t) idx = i; else break;
    }
    const cur = milestones[idx];
    const next = milestones[idx + 1];

    const ringLabel = $('ringLabel');
    if (ringLabel) {
      if (!state.quitTime) ringLabel.textContent = 'ابدأ رحلتك';
      else if (!next) ringLabel.textContent = 'أتممت الرحلة! 🏆';
      else ringLabel.textContent = 'إلى ' + next.title;
    }

    updateBodyCard(minsElapsed, cur, next, ms);

    const fg = $('ringFg');
    if (fg) {
      const C = 2 * Math.PI * 52;
      fg.setAttribute('stroke-dasharray', C);
      let prog = 0;
      if (state.quitTime && next) {
        const span = next.t - cur.t;
        const done = minsElapsed - cur.t;
        prog = Math.min(1, Math.max(0, done / span));
      } else if (state.quitTime && !next) {
        prog = 1;
      }
      fg.setAttribute('stroke-dashoffset', C * (1 - prog));
    }

    if (totalSec !== lastSec) {
      lastSec = totalSec;
      checkMilestoneCelebration(idx);
    }

    renderJourney(minsElapsed);
  }

  let celebratedIdx = -1;
  function checkMilestoneCelebration(idx) {
    if (!state.quitTime) return;
    if (idx > celebratedIdx && idx > 0) {
      celebratedIdx = idx;
      const m = milestones[idx];
      toast(`🎉 وصلت: ${m.title}`);
      confetti();
      haptic(40);
    }
  }

  function updateBodyCard(minsElapsed, cur, next, ms) {
    const icon = $('bodyIcon');
    const title = $('bodyTitle');
    const desc = $('bodyDesc');
    const nextName = $('nextMilestoneName');
    const prog = $('bodyProgress');
    const timeLeft = $('bodyTimeLeft');
    if (!icon) return;

    if (!state.quitTime) {
      icon.textContent = '🌱';
      title.textContent = 'ابدأ رحلتك';
      desc.textContent = 'اضغط "ابدأ الآن" لبدء متابعة التعافي.';
      if (nextName) nextName.textContent = milestones[1].title;
      if (prog) prog.style.width = '0%';
      if (timeLeft) timeLeft.textContent = '—';
      return;
    }
    icon.textContent = cur.icon;
    title.textContent = cur.title;
    desc.textContent = cur.desc;
    if (next) {
      if (nextName) nextName.textContent = next.title;
      const span = next.t - cur.t;
      const done = minsElapsed - cur.t;
      const p = Math.min(100, Math.max(0, (done / span) * 100));
      if (prog) prog.style.width = p + '%';
      const remaining = (next.t - minsElapsed) * 60000;
      if (timeLeft) timeLeft.textContent = 'الوقت المتبقي: ' + formatDuration(remaining);
    } else {
      if (nextName) nextName.textContent = 'أتممت جميع المراحل 🏆';
      if (prog) prog.style.width = '100%';
      if (timeLeft) timeLeft.textContent = 'لقد وصلت إلى 15 سنة من التعافي!';
    }
  }

  function renderJourney(minsElapsed) {
    const list = $('journeyList');
    if (!list) return;
    let html = '';
    milestones.forEach((m, i) => {
      let cls = 'upcoming';
      if (minsElapsed >= m.t) {
        if (i === milestones.length - 1 || minsElapsed < milestones[i + 1].t) cls = 'current';
        else cls = 'done';
      }
      const statusIcon = cls === 'done' ? '✓' : (cls === 'current' ? '●' : '○');
      html += `<div class="journey-item ${cls}">
        <div class="journey-node">${m.icon}</div>
        <div class="journey-body">
          <div class="journey-time">${m.title}</div>
          <div class="journey-title">${statusIcon} ${m.title}</div>
          <div class="journey-desc">${m.desc}</div>
        </div>
      </div>`;
    });
    list.innerHTML = html;
  }

  function dailySavings() {
    const cigPerDay = parseFloat(state.cigPerDay) || 0;
    const packPrice = parseFloat(state.packPrice) || 0;
    const cigPerPack = parseFloat(state.cigPerPack) || 20;
    if (cigPerPack <= 0) return 0;
    return (cigPerDay / cigPerPack) * packPrice;
  }
  function totalSavedAmount() {
    const days = elapsedMs() / (1000 * 60 * 60 * 24);
    return dailySavings() * days;
  }
  function spentAmount() {
    return state.rewards.filter(r => r.claimed).reduce((s, r) => s + (parseFloat(r.cost) || 0), 0);
  }
  function availableFunds() {
    return Math.max(0, totalSavedAmount() - spentAmount());
  }

  function animateNumber(el, to) {
    if (!el) return;
    const from = parseFloat(el.dataset.val || '0') || 0;
    const start = performance.now();
    const dur = 600;
    function step(t) {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (to - from) * eased;
      el.textContent = v.toFixed(2);
      if (p < 1) requestAnimationFrame(step);
      else el.dataset.val = String(to);
    }
    requestAnimationFrame(step);
  }

  function renderRewards() {
    const set = (id, v) => { const e = $(id); if (e) e.value = v; };
    set('cigPerDay', state.cigPerDay);
    set('packPrice', state.packPrice);
    set('cigPerPack', state.cigPerPack);
    const cur = $('currency'); if (cur) cur.value = state.currency;

    const ts = totalSavedAmount();
    animateNumber($('totalSaved'), ts);
    const sc = $('savedCurrency'); if (sc) sc.textContent = state.currency;
    const af = $('availableFunds');
    if (af) af.textContent = availableFunds().toFixed(2) + ' ' + state.currency;

    const list = $('rewardsList');
    if (!list) return;
    let html = '';
    state.rewards.forEach(r => {
      const canClaim = !r.claimed && availableFunds() >= (parseFloat(r.cost) || 0);
      const progress = Math.min(100, (availableFunds() / (parseFloat(r.cost) || 1)) * 100);
      html += `<div class="reward ${r.claimed ? 'claimed' : ''}">
        <div class="ricon">${r.icon || '🎁'}</div>
        <div style="flex:1;">
          <div class="rname">${escapeHtml(r.name)}</div>
          <div class="reward-progress"><div class="reward-progress-fill" style="width:${r.claimed ? 100 : progress}%"></div></div>
        </div>
        <div class="rcost">${r.cost} ${state.currency}</div>
        ${r.claimed
          ? '<span class="muted">تم الحصول</span>'
          : `<button class="btn small gold" data-claim="${r.id}" ${canClaim ? '' : 'disabled'}>استحقاق</button>`}
      </div>`;
    });
    list.innerHTML = html;
    list.querySelectorAll('[data-claim]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-claim'));
        const rw = state.rewards.find(x => x.id === id);
        if (rw && !rw.claimed && availableFunds() >= (parseFloat(rw.cost) || 0)) {
          rw.claimed = true;
          saveState();
          toast('🎉 مبروك! حصلت على ' + rw.name);
          confetti();
          haptic(60);
          renderRewards();
        }
      });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function bindEvents() {
    const btnStart = $('btnStart');
    if (btnStart) btnStart.addEventListener('click', () => {
      state.quitTime = Date.now();
      celebratedIdx = 0;
      saveState();
      toast('بدأت رحلتك! 🌱');
      haptic(30);
      updateCounter();
      if ($('lastSmokeInput')) $('lastSmokeInput').value = formatDT(state.quitTime);
    });

    const btnApply = $('btnApplyTime');
    if (btnApply) btnApply.addEventListener('click', () => {
      const v = $('lastSmokeInput').value;
      if (!v) { toast('اختر وقتاً'); return; }
      const ts = new Date(v).getTime();
      if (isNaN(ts)) { toast('وقت غير صالح'); return; }
      state.quitTime = ts;
      saveState();
      toast('تم تحديث الوقت');
      haptic(20);
      updateCounter();
    });

    const btnReset = $('btnReset');
    if (btnReset) btnReset.addEventListener('click', () => {
      if (!confirm('إعادة ضبط كل البيانات؟')) return;
      state.quitTime = null;
      saveState();
      updateCounter();
      toast('تمت إعادة الضبط');
    });

    ['cigPerDay', 'packPrice', 'cigPerPack'].forEach(id => {
      const el = $(id);
      if (el) el.addEventListener('change', (e) => {
        if (id === 'cigPerDay') state.cigPerDay = e.target.value;
        if (id === 'packPrice') state.packPrice = e.target.value;
        if (id === 'cigPerPack') state.cigPerPack = e.target.value;
        saveState();
        renderRewards();
      });
    });
    const cur = $('currency');
    if (cur) cur.addEventListener('change', (e) => {
      state.currency = e.target.value; saveState(); renderRewards();
    });

    const btnAdd = $('btnAddReward');
    if (btnAdd) btnAdd.addEventListener('click', () => {
      const name = $('newRewardName').value.trim();
      const cost = parseFloat($('newRewardCost').value);
      if (!name || isNaN(cost) || cost <= 0) { toast('أدخل اسم وتكلفة'); return; }
      const icon = rewardIcons[Math.floor(Math.random() * rewardIcons.length)];
      state.rewards.push({ id: state.nextRewardId++, name, cost, claimed: false, icon });
      $('newRewardName').value = '';
      $('newRewardCost').value = '';
      saveState();
      renderRewards();
      toast('تمت إضافة المكافأة');
      haptic(20);
    });

    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const v = tab.getAttribute('data-view');
        document.querySelectorAll('.view').forEach(x => x.classList.remove('active'));
        const view = $(v);
        if (view) view.classList.add('active');
        if (v === 'viewRewards') renderRewards();
        haptic(8);
      });
    });

    const modal = $('modalEmergency');
    const fab = $('fabEmergency');
    if (fab) fab.addEventListener('click', () => {
      if (modal) modal.classList.add('show');
      haptic(20);
    });
    const btnClose = $('btnCloseBreath');
    if (btnClose) btnClose.addEventListener('click', () => { stopBreath(); if (modal) modal.classList.remove('show'); });
    const btnStartBreath = $('btnStartBreath');
    if (btnStartBreath) btnStartBreath.addEventListener('click', startBreath);

    const btnExport = $('btnExport');
    if (btnExport) btnExport.addEventListener('click', exportData);
    const btnImport = $('btnImport');
    if (btnImport) btnImport.addEventListener('click', () => $('importFile').click());
    const importFile = $('importFile');
    if (importFile) importFile.addEventListener('change', importData);
    const btnCopyBackup = $('btnCopyBackup');
    if (btnCopyBackup) btnCopyBackup.addEventListener('click', copyBackupCode);
    const btnRestoreCode = $('btnRestoreCode');
    if (btnRestoreCode) btnRestoreCode.addEventListener('click', restoreFromCode);
  }

  let breathTimer = null;
  let breathRemaining = 60;
  let breathPhase = 'inhale';
  function startBreath() {
    breathRemaining = 60;
    const circle = $('breathCircle');
    const phaseEl = $('breathPhase');
    const prog = $('breathProgress');
    if (circle) circle.textContent = breathRemaining;
    if (phaseEl) phaseEl.textContent = 'شهيق...';
    if (circle) { circle.classList.remove('exhale'); circle.classList.add('inhale'); }
    if (prog) prog.style.width = '100%';
    if (breathTimer) clearInterval(breathTimer);
    breathTimer = setInterval(() => {
      breathRemaining--;
      if (breathRemaining <= 0) {
        if (circle) circle.textContent = '0';
        if (phaseEl) phaseEl.textContent = 'أحسنت! 🎉';
        if (prog) prog.style.width = '0%';
        stopBreath();
        confetti();
        haptic(60);
        return;
      }
      if (circle) circle.textContent = breathRemaining;
      if (prog) prog.style.width = (breathRemaining / 60 * 100) + '%';
      const cyclePos = (60 - breathRemaining) % 10;
      if (cyclePos < 4) {
        if (breathPhase !== 'inhale') {
          breathPhase = 'inhale';
          if (phaseEl) phaseEl.textContent = 'شهيق...';
          if (circle) { circle.classList.remove('exhale'); circle.classList.add('inhale'); }
        }
      } else {
        if (breathPhase !== 'exhale') {
          breathPhase = 'exhale';
          if (phaseEl) phaseEl.textContent = 'زفير...';
          if (circle) { circle.classList.remove('inhale'); circle.classList.add('exhale'); }
        }
      }
    }, 1000);
  }
  function stopBreath() { if (breathTimer) { clearInterval(breathTimer); breathTimer = null; } }

  function confetti() {
    const canvas = $('confetti');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const pieces = [];
    const colors = ['#27c485', '#e5b94c', '#ff6b6b', '#ffffff', '#1fa86f'];
    for (let i = 0; i < 120; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 100,
        r: 4 + Math.random() * 6,
        c: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2
      });
    }
    let frames = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
        ctx.restore();
      });
      frames++;
      if (frames < 180) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(draw);
  }

  function exportData() {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nafas-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('تم تصدير البيانات');
    } catch (e) {
      toast('فشل التصدير: ' + e.message);
    }
  }

  function importData(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        state = Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed);
        saveState();
        toast('تم استيراد البيانات');
        haptic(30);
        updateCounter();
        renderRewards();
        if (state.quitTime && $('lastSmokeInput')) $('lastSmokeInput').value = formatDT(state.quitTime);
      } catch (err) {
        toast('ملف غير صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function copyBackupCode() {
    try {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).then(() => toast('تم نسخ رمز النسخة الاحتياطية'));
      } else {
        prompt('انسخ الرمز:', code);
      }
    } catch (e) {
      toast('فشل: ' + e.message);
    }
  }

  function restoreFromCode() {
    const code = prompt('الصق رمز النسخة الاحتياطية:');
    if (!code) return;
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const parsed = JSON.parse(json);
      state = Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed);
      saveState();
      toast('تم الاستعادة');
      haptic(30);
      updateCounter();
      renderRewards();
      if (state.quitTime && $('lastSmokeInput')) $('lastSmokeInput').value = formatDT(state.quitTime);
    } catch (e) {
      toast('رمز غير صالح');
    }
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const banner = $('installBanner');
    if (banner) banner.classList.add('show');
  });
  function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => {
      deferredPrompt = null;
      const banner = $('installBanner');
      if (banner) banner.classList.remove('show');
    });
  }

  function init() {
    bindEvents();
    if (state.quitTime && $('lastSmokeInput')) $('lastSmokeInput').value = formatDT(state.quitTime);
    const tip = $('tipText');
    if (tip) tip.textContent = tips[Math.floor(Math.random() * tips.length)];
    updateCounter();
    setInterval(updateCounter, 1000);
    renderRewards();

    const btnInstall = $('btnInstall');
    if (btnInstall) btnInstall.addEventListener('click', installApp);
    const btnDismissInstall = $('btnDismissInstall');
    if (btnDismissInstall) btnDismissInstall.addEventListener('click', () => {
      const banner = $('installBanner');
      if (banner) banner.classList.remove('show');
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.Nafas = { state, saveState };
})();
