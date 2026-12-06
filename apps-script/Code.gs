/**
 * Design Quiz — API (Apps Script, прив'язаний до Google-таблиці).
 *
 * Розгортання: Deploy → New deployment → Web app
 *   Execute as: Me
 *   Who has access: Anyone
 * Отриманий URL (.../exec) встав у config.js сайту.
 *
 * Сайт (квіз і дашборд) живе окремо — на GitHub Pages / Netlify.
 * Таблиця й цей код лишаються лише у твоєму Google-акаунті.
 */

// ⚠️ Пароль до дашборду. Заміни на свій довгий ключ.
const ADMIN_KEY = 'zmini-mene-na-svij-kljuch';

// Адреса сайту з квізом (напр. https://yevgen.github.io/design-quiz/).
// Необов'язково: дашборд і сам визначить її. Потрібно, лише якщо дашборд і квіз на різних адресах.
const QUIZ_URL = '';

const SHEET_NAME = 'Відповіді';
const HEADERS = ['id', 'group', 'name', 'score', 'maxScore', 'durationSec', 'startedAt', 'finishedAt', 'submittedAt', 'answers', 'device'];
const DEFAULT_GROUP = 'general';
// Скільки хвилин після спливання таймера ще приймаються відповіді від тих, хто вже почав.
const GRACE_MIN = 10;

/**
 * Питання. c — індекс правильної відповіді (з нуля), p — бали.
 * kind: 'text' (за замовчуванням) | 'glyph' (варіанти — символи) | 'image' (з ілюстрацією).
 * os — стилі для гліфів: b — жирний, bi — жирний курсив.
 */
const QUIZ = [
  { q: 'Чи є чорний, білий та сірий кольорами?', o: ['так', 'ні'], c: 1, p: 1 },
  { q: 'Як називається кольорова модель, яку всі знають як CMYK?', o: ['адитивна', 'субстрактивна', 'мультиплікативна', 'дивайдерна'], c: 1, p: 1 },
  { q: 'Хто придумав колірне коло?', o: ['Йоханнес Іттен', 'Йохан Вольфганг Гете', 'Філіп Отто Рунге', 'Мішель Шеврель'], c: 0, p: 1 },
  { q: 'Якої кольорової палітри не існує?', o: ['монохромна', 'компліментарна', 'тріадна', 'доповнююча'], c: 3, p: 1 },
  { q: 'Що є найменшою одиницею композиції?', o: ['точка', 'лінія', 'обʼєкт', 'вектор'], c: 0, p: 1 },
  { q: 'Якого виду композиції не існує?', o: ['радіальна', 'інвертна Y', 'правило третин', 'гептагональна'], c: 3, p: 1 },
  { q: 'Скільки колонок в Bootstrap?', o: ['4', '6', '10', '12'], c: 3, p: 1 },
  { q: 'Якого правила композиції не існує?', o: ['негативний простір', 'якірний обʼєкт', 'ритм', 'суперсиметрія'], c: 3, p: 2 },
  { q: 'Який вид виключки найкраще підходить для діджитала?', o: ['ліва', 'права', 'центральна', 'по формату'], c: 0, p: 1 },
  { q: 'Який вид виключки категорично заборонений в діджиталі?', o: ['ліва', 'права', 'центральна', 'по формату'], c: 3, p: 1 },
  { q: 'Регулювання міжлітерних інтервалів для досягнення рівномірної щільності шрифта всього тексту — це', o: ['трекінг', 'кернінг', 'міжсловні пробіли', 'відбивка'], c: 0, p: 1 },
  { q: 'Флерон — це', o: ['❦', '&', '[ … ]', 'ä', 'Ø', 'Æ'], os: ['', '', '', 'b', 'bi', 'b'], kind: 'glyph', c: 0, p: 2 },
  { q: 'Яка оптимальна довжина рядка тексту?', o: ['50–75 символів', '100–120 символів', '400 px', '3 columns'], c: 0, p: 1 },
  { q: 'Який середній розмір кінчика пальця людини?', o: ['8–10 мм²', '10–14 мм²', '48 points', '16 px'], c: 0, p: 2 },
  { q: 'Ефект Зейгарник формулюється так:', o: [
      'Користувачі схильні найкраще запамʼятовувати перший та останній елементи в серії',
      'Користувачі запамʼятовують незавершені або перервані завдання краще, ніж завершені',
      'Обʼєкти, що знаходяться поруч один з одним, сприймаються користувачем як одна група',
      'Коли є кілька схожих обʼєктів, найімовірніше запамʼятається той, що відрізняється від інших'
    ], c: 1, p: 1 },
  { q: 'Тестування, яке дозволяє визначити інтерес юзера до певного функціоналу/фічі без повної імплементації цієї фічі, — це', o: ['usability testing', 'diary studies', 'fake door testing', 'cognitive walkthrough'], c: 2, p: 2 },
  { q: 'Це —', o: ['skeleton loading', 'low fidelity browser prototype'], kind: 'image', c: 0, p: 1 },
  { q: 'Дизайн-патерн, при якому змінюється швидкість та, іноді, напрямок скролу вебсторінки, — це', o: ['scrolljacking', 'scroll fading', 'infinite scroll', 'diagonal scroll'], c: 0, p: 3 },
  { q: 'Якої стадії немає в Double Diamond?', o: ['develop', 'testing', 'discover', 'define'], c: 1, p: 1 },
  { q: 'Якого дизайн-процесу не існує?', o: ['IDEO Human Centered Design Model', 'Stanford D School Design Thinking Model', 'ZURB Design Thinking Model', 'IBM Design Sprint Model'], c: 3, p: 3 },
  { q: 'Візуальна структура, яка дозволяє дизайнерам запровадити нові концепції в існуюче розуміння домену так, щоб можна було отримати новий зміст, — це', o: ['концептуальне мапування', 'перцептивне мапування', 'когнітивне мапування', 'поведінкове мапування'], c: 0, p: 3 },
  { q: 'Чи існує таке дослідження, як «лист-визнання у коханні»?', o: ['так', 'ні'], c: 0, p: 1 },
  { q: 'Чи існує таке дослідження, як «лист про розрив відносин»?', o: ['так', 'ні'], c: 0, p: 1 },
  { q: 'Чи існує таке дослідження, як «лист про відновлення відносин»?', o: ['так', 'ні'], c: 1, p: 1 },
  { q: 'Що не вимагає залучення юзерів?', o: ['SUM', 'Error rate', 'GOMS', 'SUS'], c: 2, p: 1 },
  { q: 'Хто є автором Lean Canvas?', o: ['Олександр Остервальдер', 'Еш Моріа', 'Якоб Нільсен', 'Брюс Тогняцціні'], c: 1, p: 1 },
  { q: 'Яке правило не декларується в книжці «Запитай маму» Роба Фітцпатрика?', o: ['Запитуйте про історії з життя', 'Запитуйте про конкретні речі, які відбувались у минулому', 'Менше говоріть та більше слухайте', 'Ставте лише закриті питання'], c: 3, p: 1 },
  { q: 'Якого виду валідації вашого інтерфейсного дизайн-рішення не існує?', o: ['юзабіліті-тестування', 'закони UX', 'принципи Брюса Тогняцціні', 'спліт-тестування', '10 правил дизайну Дітера Рамса', 'коридорне тестування'], c: 4, p: 2 },
  { q: 'Якого виду ідеації не існує?', o: ['SCAMPER', 'суп з каміння', 'метод Сальвадора Далі', 'seven thinking hats'], c: 3, p: 3 },
  { q: 'Хто придумав методику «The 5 Whys»?', o: ['Сакіті Тойода', 'Алан Купер', 'Джеф Соро', 'Олександр Трегуб'], c: 0, p: 3 },
  { q: 'Хто придумав «Метод котелка»?', o: ['Джон Яблонскі', 'Дональд Норман', 'Олександр Трегуб', 'Артемій Лєбєдєв'], c: 2, p: 1 },
  { q: 'Який слоган #1 від NNGroup?', o: ['Якщо ти не перевіряєш — ти вгадуєш', 'UX — це люди', 'Ти не є користувач', 'Не ухвалюй рішення зарано'], c: 2, p: 1 },
  { q: 'Якого етапу немає в «моделі гачка» з HOOKED Ніра Ейяля?', o: ['тригер', 'дія', 'захоплення', 'змінна винагорода', 'інвестиція'], c: 2, p: 3 },
  { q: 'Як називається метод валідації дизайну, при якому залучаються розробники, дослідники, користувачі та проводиться сесія, на якій група учасників проходить необхідні сценарії з метою пошуку проблем?', o: ['pluralistic walkthrough', 'usability testing', 'cognitive walkthrough', 'guerilla testing'], c: 0, p: 2 },
  { q: 'Чого немає в 5W1H?', o: ['Who?', 'What?', 'When?', 'What da Fuck?', 'Where?', 'Why?', 'How?'], c: 3, p: 1 },
  { q: 'Якого етапу немає в AARRR Framework?', o: ['Activation', 'Referral', 'Acquisition', 'Revenue', 'Attention', 'Retention'], c: 4, p: 1 }
];

const MAX_SCORE = QUIZ.reduce(function (s, q) { return s + q.p; }, 0);

/* ───────────── HTTP ───────────── */

function doGet() {
  return json_({ ok: true, data: 'Design Quiz API працює. Сайт квізу — окремо.' });
}

/**
 * Єдина точка входу. Сайт надсилає JSON як text/plain (так браузер не робить preflight-запит).
 * { action, group, device, payload, key, ... }
 */
function doPost(e) {
  let out;
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const device = String(b.device || '').trim().slice(0, 64);
    switch (b.action) {
      case 'quiz':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = quizFor_(b.group, device); break;
      case 'submit':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = submit_(b.payload || {}, device); break;
      case 'adminOverview': out = adminOverview(b.key); break;
      case 'adminGroup': out = adminGroup(b.key, b.group); break;
      case 'adminQuiz': out = adminQuiz(b.key); break;
      case 'adminCreateGroup': out = adminCreateGroup(b.key, b.title); break;
      case 'adminSetOpen': out = adminSetOpen(b.key, b.group, b.open, b.minutes); break;
      case 'adminReset': out = adminReset(b.key, b.group); break;
      default: throw new Error('Невідома дія.');
    }
    out = { ok: true, data: out };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ───────────── Для студента ───────────── */

function quizFor_(group, device) {
  group = normalizeGroup_(group);
  const meta = groups_()[group];
  const prev = findResult_(group, device);
  return {
    group: group,
    round: meta ? (meta.round || 0) : 0,
    open: isOpen_(meta, 0),
    done: prev ? { score: prev.score, name: prev.name } : null,
    total: QUIZ.length,
    questions: QUIZ.map(function (q, i) {
      return { i: i, text: q.q, options: q.o, styles: q.os || null, kind: q.kind || 'text' };
    })
  };
}

function findResult_(group, device) {
  const rows = readRows_();
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].group === group && rows[i].device === device) return rows[i];
  }
  return null;
}

function submit_(payload, device) {
  const group = normalizeGroup_(payload.group);
  const meta = groups_()[group];
  if (!isOpen_(meta, GRACE_MIN)) throw new Error('Прийом відповідей для цієї групи закрито.');

  const name = String(payload.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) throw new Error('Вкажи імʼя.');

  const answers = Array.isArray(payload.answers) ? payload.answers : [];
  if (answers.length !== QUIZ.length) throw new Error('Не всі відповіді дійшли. Спробуй ще раз.');

  let score = 0;
  const clean = answers.map(function (a, i) {
    const n = Number(a);
    const v = Number.isInteger(n) && n >= 0 && n < QUIZ[i].o.length ? n : -1;
    if (v === QUIZ[i].c) score += QUIZ[i].p;
    return v;
  });

  const started = toDate_(payload.startedAt);
  const finished = toDate_(payload.finishedAt);
  let duration = Math.round((finished - started) / 1000);
  if (!isFinite(duration) || duration < 0) duration = 0;
  duration = Math.min(duration, 6 * 3600);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Одна спроба з одного пристрою в межах групи: повторне надсилання повертає перший результат.
    const prev = findResult_(group, device);
    if (prev) return { score: prev.score, max: MAX_SCORE, repeat: true };
    if (!meta) saveGroupMeta_(group, { open: true, round: 0, createdAt: new Date().toISOString() });
    sheet_().appendRow([
      Utilities.getUuid(), group, name, score, MAX_SCORE, duration,
      started, finished, new Date(), JSON.stringify(clean), device
    ]);
  } finally {
    lock.releaseLock();
  }
  return { score: score, max: MAX_SCORE };
}

/* ───────────── Для дашборду ───────────── */

function adminOverview(key) {
  auth_(key);
  const counts = {};
  readRows_().forEach(function (r) { counts[r.group] = (counts[r.group] || 0) + 1; });
  const meta = groups_();
  Object.keys(counts).forEach(function (g) { if (!meta[g]) meta[g] = { open: true, round: 0 }; });
  const list = Object.keys(meta).map(function (g) {
    return { group: g, count: counts[g] || 0, open: isOpen_(meta[g], 0), createdAt: meta[g].createdAt || '' };
  }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)) || a.group.localeCompare(b.group); });
  return {
    groups: list,
    quizUrl: QUIZ_URL,
    sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    max: MAX_SCORE,
    total: QUIZ.length
  };
}

/** Ключ відповідей для вкладки «Квіз» дашборду. */
function adminQuiz(key) {
  auth_(key);
  return {
    max: MAX_SCORE,
    questions: QUIZ.map(function (q, i) {
      return { i: i, text: q.q, options: q.o, styles: q.os || null, kind: q.kind || 'text', correct: q.c, points: q.p };
    })
  };
}

function adminGroup(key, group) {
  auth_(key);
  group = normalizeGroup_(group);
  const meta = groups_()[group] || { open: true, round: 0 };
  const rows = readRows_().filter(function (r) { return r.group === group; });

  const stats = QUIZ.map(function (q, i) {
    return { i: i, text: q.q, points: q.p, answer: q.o[q.c], correct: 0, incorrect: 0 };
  });
  rows.forEach(function (r) {
    r.answers.forEach(function (a, i) {
      if (!stats[i]) return;
      if (a === QUIZ[i].c) stats[i].correct++; else stats[i].incorrect++;
    });
  });

  return {
    group: group,
    open: isOpen_(meta, 0),
    closesAt: isOpen_(meta, 0) && meta.closesAt ? meta.closesAt : null,
    max: MAX_SCORE,
    participants: rows.map(function (r) {
      return { id: r.id, name: r.name, score: r.score, durationSec: r.durationSec, finishedAt: r.finishedAt };
    }),
    questions: stats
  };
}

function adminCreateGroup(key, title) {
  auth_(key);
  const group = normalizeGroup_(title);
  if (!groups_()[group]) saveGroupMeta_(group, { open: true, round: 0, createdAt: new Date().toISOString() });
  return group;
}

/** Відкриває або закриває групу. minutes — 15, 30 або 60: відкрити з таймером, після якого квіз закриється сам. */
function adminSetOpen(key, group, open, minutes) {
  auth_(key);
  group = normalizeGroup_(group);
  const meta = groups_()[group] || { round: 0, createdAt: new Date().toISOString() };
  meta.open = !!open;
  const m = [15, 30, 60].indexOf(Number(minutes)) >= 0 ? Number(minutes) : 0; // лише фіксовані варіанти
  meta.closesAt = meta.open && m > 0 ? new Date(Date.now() + m * 60000).toISOString() : null;
  saveGroupMeta_(group, meta);
  return { open: isOpen_(meta, 0), closesAt: meta.closesAt };
}

/** Видаляє всі результати групи. Студенти цієї групи зможуть пройти квіз знову. */
function adminReset(key, group) {
  auth_(key);
  group = normalizeGroup_(group);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const last = sh.getLastRow();
    let removed = 0;
    if (last >= 2) {
      const range = sh.getRange(2, 1, last - 1, HEADERS.length);
      const values = range.getValues();
      const keep = values.filter(function (r) { return String(r[1]) !== group; });
      removed = values.length - keep.length;
      if (removed) {
        range.clearContent();
        if (keep.length) sh.getRange(2, 1, keep.length, HEADERS.length).setValues(keep);
      }
    }
    const meta = groups_()[group] || { open: true, createdAt: new Date().toISOString() };
    meta.round = (meta.round || 0) + 1;
    saveGroupMeta_(group, meta);
    return removed;
  } finally {
    lock.releaseLock();
  }
}

/* ───────────── Службове ───────────── */

/** Чи відкрита група зараз. graceMin — запас хвилин після спливання таймера. */
function isOpen_(meta, graceMin) {
  if (!meta) return true;
  if (meta.open === false) return false;
  if (meta.closesAt) {
    const t = new Date(meta.closesAt).getTime();
    if (isFinite(t) && Date.now() > t + (graceMin || 0) * 60000) return false;
  }
  return true;
}

function auth_(key) {
  if (!key || String(key) !== ADMIN_KEY) {
    Utilities.sleep(800); // гальмуємо підбір ключа
    throw new Error('Невірний ключ доступу.');
  }
}

function normalizeGroup_(s) {
  const g = String(s || '').trim().toLowerCase()
    .replace(/[^a-z0-9а-щьюяіїєґ_-]+/gi, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return g || DEFAULT_GROUP;
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('B:C').setNumberFormat('@'); // групи та імена — завжди текст
    sh.getRange('K:K').setNumberFormat('@');
  }
  return sh;
}

function readRows_() {
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEADERS.length).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) {
      let answers = [];
      try { answers = JSON.parse(r[9] || '[]'); } catch (err) { answers = []; }
      return {
        id: String(r[0]),
        group: String(r[1]),
        name: String(r[2]),
        score: Number(r[3]) || 0,
        durationSec: Number(r[5]) || 0,
        finishedAt: r[7] instanceof Date ? r[7].toISOString() : String(r[7] || ''),
        answers: answers,
        device: String(r[10] || '').trim()
      };
    });
}

function groups_() {
  const raw = PropertiesService.getScriptProperties().getProperty('groups');
  try { return raw ? JSON.parse(raw) : {}; } catch (err) { return {}; }
}

function saveGroupMeta_(group, meta) {
  const all = groups_();
  all[group] = meta;
  PropertiesService.getScriptProperties().setProperty('groups', JSON.stringify(all));
}

function toDate_(v) {
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date() : d;
}

/** Запусти один раз вручну з редактора, щоб створити аркуш і надати доступи. */
function setup() {
  sheet_().getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  Logger.log('Готово. Максимум балів: ' + MAX_SCORE + ', питань: ' + QUIZ.length);
}
