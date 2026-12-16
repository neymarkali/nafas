/* Nafas — granular journey override (half-hour / hourly body changes) */
'use strict';

const GRANULAR_JOURNEY = [
  { at: 20 * 60 * 1000, title: '20 دقيقة', desc: 'ضغط الدم ومعدل ضربات القلب يبدآن بالانتعاش', icon: '⏱️' },
  { at: 30 * 60 * 1000, title: '30 دقيقة', desc: 'مستوى النيكوتين يبدأ بالانخفاض؛ تدفق الدم يتحسن', icon: '🔄' },
  { at: 1 * 3600 * 1000, title: '1 ساعة', desc: 'يبدأ الجسم بالتخلص من سموم التبغ', icon: '🧹' },
  { at: 2 * 3600 * 1000, title: '2 ساعة', desc: 'مستوى النيكوتين في الدم يبدأ بالانخفاض', icon: '📉' },
  { at: 4 * 3600 * 1000, title: '4 ساعات', desc: 'استمرار انخفاض النيكوتين؛ تحسن تدريجي في الدورة', icon: '🔄' },
  { at: 8 * 3600 * 1000, title: '8 ساعات', desc: 'مستوى أول أكسيد الكربون ينخفض للنصف؛ تتعافى مستويات الأكسجين', icon: '🫁' },
  { at: 12 * 3600 * 1000, title: '12 ساعة', desc: 'أول أكسيد الكربون يعود إلى طبيعية؛ الأكسجين طبيعي', icon: '💨' },
  { at: 24 * 3600 * 1000, title: '24 ساعة', desc: 'النيكوتين يُزال من الدم؛ خطر النوبة القلبية يبدأ بالانخفاض', icon: '❤️' },
  { at: 48 * 3600 * 1000, title: '48 ساعة', desc: 'نهايات الأعصاب تتعافى؛ حاسة التذوق والشم تحسنان', icon: '👃' },
  { at: 72 * 3600 * 1000, title: '72 ساعة', desc: 'القصبات الهوائية ترتخي؛ التنفس أسهل؛ طاقة أعلى', icon: '🌬️' },
  { at: 5 * 86400 * 1000, title: '5 أيام', desc: 'نهايات الأعصاب تتعافى أكثر؛ تحسن في الحس', icon: '🧠' },
  { at: 7 * 86400 * 1000, title: '1 أسبوع', desc: 'المسالك الهوائية ترتاح؛ التنفس أسهل؛ ارتفاع الطاقة', icon: '🚶' },
  { at: 10 * 86400 * 1000, title: '10 أيام', desc: 'الدورة الدموية في اللثة والأسنان تصبح كغير المدخن', icon: '🦷' },
  { at: 14 * 86400 * 1000, title: '2 أسبوع', desc: 'الدورة الدموية تتحسن؛ المشي أسهل', icon: '🏃' },
  { at: 21 * 86400 * 1000, title: '3 أسابيع', desc: 'تنتهي أعراض الانسحاب (غضب، قلق، أرق، تململ)', icon: '😴' },
  { at: 30 * 86400 * 1000, title: '1 شهر', desc: 'السعال وضيق التنفس تتناقصان', icon: '💪' },
  { at: 60 * 86400 * 1000, title: '2 شهر', desc: 'وظائف الرئة تتحسن تدريجياً', icon: '🫁' },
  { at: 90 * 86400 * 1000, title: '90 يوم', desc: 'وظائف الرئة تزداد حتى 10-30%؛ تنفس أسهل وأكثر راحة', icon: '🏆' }
];

function renderJourney() {
  const list = document.querySelector('#journeyList');
  if (!list) return;
  const startedAt = (typeof state !== 'undefined' && state.startedAt) ? state.startedAt : null;
  const elapsed = startedAt ? Date.now() - new Date(startedAt).getTime() : 0;
  list.innerHTML = GRANULAR_JOURNEY.map(j => {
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

// Re-render now and keep rendering via a backup interval
try { renderJourney(); } catch (e) { console.error(e); }
setInterval(renderJourney, 60000);
