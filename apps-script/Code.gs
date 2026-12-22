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
const HEADERS = ['id', 'group', 'name', 'score', 'maxScore', 'durationSec', 'startedAt', 'finishedAt', 'submittedAt', 'answers', 'device', 'times'];
const DEFAULT_GROUP = 'general';
// Скільки хвилин після спливання таймера ще приймаються відповіді від тих, хто вже почав.
const GRACE_MIN = 10;

/**
 * Питання. c — індекс правильної відповіді (з нуля), p — бали.
 * kind: 'text' (за замовчуванням) | 'glyph' (варіанти — символи) | 'image' (з ілюстрацією).
 * os — стилі для гліфів: b — жирний, bi — жирний курсив.
 */
// Ілюстрація до питання «Це —» (скелетон YouTube), вбудована як data URL.
const IMG_SKELETON = 'data:image/webp;base64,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';

const QUIZ = [
  { q: 'Чи є чорний, білий та сірий кольорами?', o: ['Так', 'Ні'], c: 1, p: 1 },
  { q: 'Як називається кольорова модель, яку всі знають як CMYK?', o: ['Адитивна', 'Субстрактивна', 'Мультиплікативна', 'Дивайдерна'], c: 1, p: 1 },
  { q: 'Хто придумав колірне коло?', o: ['Йоханнес Іттен', 'Йохан Вольфганг Гете', 'Філіп Отто Рунге', 'Мішель Шеврель'], c: 0, p: 1 },
  { q: 'Якої кольорової палітри не існує?', o: ['Монохромна', 'Компліментарна', 'Тріадна', 'Доповнююча'], c: 3, p: 1 },
  { q: 'Що є найменшою одиницею композиції?', o: ['Точка', 'Лінія', 'Обʼєкт', 'Вектор'], c: 0, p: 1 },
  { q: 'Якого виду композиції не існує?', o: ['Радіальна', 'Інвертна Y', 'Правило третин', 'Гептагональна'], c: 3, p: 1 },
  { q: 'Скільки колонок в Bootstrap?', o: ['4', '6', '10', '12'], c: 3, p: 1 },
  { q: 'Якого правила композиції не існує?', o: ['Негативний простір', 'Якірний обʼєкт', 'Ритм', 'Суперсиметрія'], c: 3, p: 2 },
  { q: 'Який вид виключки найкраще підходить для діджитала?', o: ['Ліва', 'Права', 'Центральна', 'По формату'], c: 0, p: 1 },
  { q: 'Який вид виключки категорично заборонений в діджиталі?', o: ['Ліва', 'Права', 'Центральна', 'По формату'], c: 3, p: 1 },
  { q: 'Регулювання міжлітерних інтервалів для досягнення рівномірної щільності шрифта всього тексту — це', o: ['Трекінг', 'Кернінг', 'Міжсловні пробіли', 'Відбивка'], c: 0, p: 1 },
  { q: 'Флерон — це', o: ['❦', '&', '[ … ]', 'ä', 'Ø', 'Æ'], os: ['', '', '', 'b', 'bi', 'b'], kind: 'glyph', c: 0, p: 2 },
  { q: 'Яка оптимальна довжина рядка тексту?', o: ['50–75 символів', '100–120 символів', '400 px', '3 columns'], c: 0, p: 1 },
  { q: 'Який середній розмір кінчика пальця людини?', o: ['8–10 мм²', '10–14 мм²', '48 points', '16 px'], c: 0, p: 2 },
  { q: 'Ефект Зейгарник формулюється так:', o: [
      'Користувачі схильні найкраще запамʼятовувати перший та останній елементи в серії',
      'Користувачі запамʼятовують незавершені або перервані завдання краще, ніж завершені',
      'Обʼєкти, що знаходяться поруч один з одним, сприймаються користувачем як одна група',
      'Коли є кілька схожих обʼєктів, найімовірніше запамʼятається той, що відрізняється від інших'
    ], c: 1, p: 1 },
  { q: 'Тестування, яке дозволяє визначити інтерес юзера до певного функціоналу/фічі без повної імплементації цієї фічі, — це', o: ['Usability testing', 'Diary studies', 'Fake door testing', 'Cognitive walkthrough'], c: 2, p: 2 },
  { q: 'Це —', o: ['Skeleton loading', 'Low fidelity browser prototype'], kind: 'image', img: IMG_SKELETON, c: 0, p: 1 },
  { q: 'Дизайн-патерн, при якому змінюється швидкість та, іноді, напрямок скролу вебсторінки, — це', o: ['Scrolljacking', 'Scroll fading', 'Infinite scroll', 'Diagonal scroll'], c: 0, p: 3 },
  { q: 'Якої стадії немає в Double Diamond?', o: ['Develop', 'Testing', 'Discover', 'Define'], c: 1, p: 1 },
  { q: 'Якого дизайн-процесу не існує?', o: ['IDEO Human Centered Design Model', 'Stanford D School Design Thinking Model', 'ZURB Design Thinking Model', 'IBM Design Sprint Model'], c: 3, p: 3 },
  { q: 'Візуальна структура, яка дозволяє дизайнерам запровадити нові концепції в існуюче розуміння домену так, щоб можна було отримати новий зміст, — це', o: ['Концептуальне мапування', 'Перцептивне мапування', 'Когнітивне мапування', 'Поведінкове мапування'], c: 0, p: 3 },
  { q: 'Чи існує таке дослідження, як «лист-визнання у коханні»?', o: ['Так', 'Ні'], c: 0, p: 1 },
  { q: 'Чи існує таке дослідження, як «лист про розрив відносин»?', o: ['Так', 'Ні'], c: 0, p: 1 },
  { q: 'Чи існує таке дослідження, як «лист про відновлення відносин»?', o: ['Так', 'Ні'], c: 1, p: 1 },
  { q: 'Що не вимагає залучення юзерів?', o: ['SUM', 'Error rate', 'GOMS', 'SUS'], c: 2, p: 1 },
  { q: 'Хто є автором Lean Canvas?', o: ['Олександр Остервальдер', 'Еш Моріа', 'Якоб Нільсен', 'Брюс Тогняцціні'], c: 1, p: 1 },
  { q: 'Яке правило не декларується в книжці «Запитай маму» Роба Фітцпатрика?', o: ['Запитуйте про історії з життя', 'Запитуйте про конкретні речі, які відбувались у минулому', 'Менше говоріть та більше слухайте', 'Ставте лише закриті питання'], c: 3, p: 1 },
  { q: 'Якого виду валідації вашого інтерфейсного дизайн-рішення не існує?', o: ['Юзабіліті-тестування', 'Закони UX', 'Принципи Брюса Тогняцціні', 'Спліт-тестування', '10 правил дизайну Дітера Рамса', 'Коридорне тестування'], c: 4, p: 2 },
  { q: 'Якого виду ідеації не існує?', o: ['SCAMPER', 'Суп з каміння', 'Метод Сальвадора Далі', 'Seven thinking hats'], c: 3, p: 3 },
  { q: 'Хто придумав методику «The 5 Whys»?', o: ['Сакіті Тойода', 'Алан Купер', 'Джеф Соро', 'Олександр Трегуб'], c: 0, p: 3 },
  { q: 'Хто придумав «Метод Казана»?', o: ['Джон Яблонскі', 'Дональд Норман', 'Олександр Трегуб', 'Артемій Лєбєдєв'], c: 2, p: 1 },
  { q: 'Який слоган #1 від NNGroup?', o: ['Якщо ти не перевіряєш — ти вгадуєш', 'UX — це люди', 'Ти не є користувач', 'Не ухвалюй рішення зарано'], c: 2, p: 1 },
  { q: 'Якого етапу немає в «моделі гачка» з HOOKED Ніра Ейяля?', o: ['Тригер', 'Дія', 'Захоплення', 'Змінна винагорода', 'Інвестиція'], c: 2, p: 3 },
  { q: 'Як називається метод валідації дизайну, при якому залучаються розробники, дослідники, користувачі та проводиться сесія, на якій група учасників проходить необхідні сценарії з метою пошуку проблем?', o: ['Pluralistic walkthrough', 'Usability testing', 'Cognitive walkthrough', 'Guerilla testing'], c: 0, p: 2 },
  { q: 'Чого немає в 5W1H?', o: ['Who?', 'What?', 'When?', 'What da Fuck?', 'Where?', 'Why?', 'How?'], c: 3, p: 1 },
  { q: 'Якого етапу немає в AARRR Framework?', o: ['Activation', 'Referral', 'Acquisition', 'Revenue', 'Attention', 'Retention'], c: 4, p: 1 }
];

const EXTRA_SHEET = 'Додані питання';
const CAND_SHEET = 'Нові питання';
const EXTRA_HEADERS = ['id', 'text', 'options', 'correct', 'points', 'addedAt', 'level', 'source'];
const FAV_SHEET = 'Обрані факти';
const FAV_HEADERS = ['id', 'addedAt'];
const SUB_SHEET = 'Підписки студентів';
const SUB_HEADERS = ['token', 'email', 'name', 'device', 'score', 'subscribedAt', 'status', 'sentAt'];
// Розбори тесту, які студент замовив собі на пошту (один на проходження).
const AN_SHEET = 'Розбори';
const AN_HEADERS = ['resultId', 'email', 'name', 'sentAt', 'wrong', 'slow'];
// Посилання в розборі — лише на довірені джерела.
const TRUSTED_HOSTS = ['nngroup.com', 'lawsofux.com', 'w3.org', 'ixdf.org', 'interaction-design.org', 'practicaltypography.com', 'mbtype.com', 'baymard.com', 'measuringu.com', 'designcouncil.org.uk', 'material.io', 'developer.apple.com', 'smashingmagazine.com', 'smashingconf.com', 'jnd.org', 'basicbooks.com', 'hachettebookgroup.com', 'sensible.com', 'momtestbook.com'];
// «Довга» правильна відповідь — на стільки довша за середній час правильних (0.35 = +35%).
const SLOW_RATIO = 1.35;
// Пошта власника — сюди йдуть службові листи й перегляд розбору.
const OWNER_EMAIL = 'olex.web.world@gmail.com';
const VISIT_SHEET = 'Відвідування';
const VISIT_HEADERS = ['device', 'page', 'at'];
const ATTEMPT_SHEET = 'Спроби';
const ATTEMPT_HEADERS = ['device', 'group', 'day', 'at'];
const ATTEMPTS_PER_DAY = 3; // скільки разів на день один пристрій може почати квіз
const CLICK_SHEET = 'Інтерес до фан фактс';
const CLICK_HEADERS = ['device', 'where', 'at'];
const PUB_SHEET = 'Опубліковані факти';
const PUB_HEADERS = ['id', 'publishedAt'];
const DEL_SHEET = 'Видалені факти';
const DEL_HEADERS = ['id', 'deletedAt'];
const CAND_HEADERS = ['id', 'text', 'options', 'correct', 'points', 'topic', 'source', 'level'];
// Рівень дизайнера, якому відповідає питання
const LEVELS = ['switcher', 'junior', 'middle', 'senior'];
function levelOf_(v, points) {
  v = String(v || '').toLowerCase();
  if (LEVELS.indexOf(v) >= 0) return v;
  return ({ 1: 'junior', 2: 'middle', 3: 'senior' })[Number(points)] || 'junior';
}

/** Повний квіз: базові питання з коду + ті, що додані з дашборду. */
/* Додані питання кешуємо на 5 хвилин: квіз відкривається без читання аркуша. Кеш скидається, коли питання додають з дашборда. */
const EXTRA_CACHE = 'extraQ:v1';
function quiz_() {
  const cache = CacheService.getScriptCache();
  let extra = null;
  try { const hit = cache.get(EXTRA_CACHE); if (hit) extra = JSON.parse(hit); } catch (err) { extra = null; }
  if (!extra) {
    extra = readSheet_(EXTRA_SHEET, EXTRA_HEADERS).map(function (r) {
      return { q: String(r[1]), o: parseJson_(r[2], []).map(capFirst_), c: Number(r[3]) || 0, p: Number(r[4]) || 1, extraId: String(r[0]), level: String(r[6] || ''), source: String(r[7] || '') };
    }).filter(function (q) { return q.q && q.o.length >= 2; });
    try { cache.put(EXTRA_CACHE, JSON.stringify(extra), 300); } catch (err) {}
  }
  return QUIZ.concat(extra);
}
function dropQuizCache_() { try { CacheService.getScriptCache().remove(EXTRA_CACHE); } catch (err) {} }
function maxScore_(Q) { return Q.reduce(function (s, q) { return s + q.p; }, 0); }

/* ───────────── HTTP ───────────── */

function doGet(e) {
  // Публічна перевірка для щотижневої розсилки: лише «увімкнена чи ні», без пошти.
  if (e && e.parameter && e.parameter.action === 'newsletterStatus') {
    return json_({ ok: true, data: { on: newsletter_().on } });
  }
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
      case 'start':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = start_(b.group, device); break;
      case 'submit':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = submit_(b.payload || {}, device); break;
      case 'adminOverview': out = adminOverview(b.key); break;
      case 'adminGroup': out = adminGroup(b.key, b.group); break;
      case 'adminQuiz': out = adminQuiz(b.key); break;
      case 'adminCreateGroup': out = adminCreateGroup(b.key, b.title); break;
      case 'adminSetOpen': out = adminSetOpen(b.key, b.group, b.open, b.minutes); break;
      case 'adminReset': out = adminReset(b.key, b.group); break;
      case 'adminCandidates': out = adminCandidates(b.key); break;
      case 'adminCandidateAdd': out = adminCandidateAdd(b.key, b.id, b.points); break;
      case 'adminCandidateDelete': out = adminCandidateDelete(b.key, b.id); break;
      case 'adminCandidateLevels': out = adminCandidateLevels(b.key, b.levels); break;
      case 'adminFactFavs': out = adminFactFavs(b.key); break;
      case 'adminFactFav': out = adminFactFav(b.key, b.id, b.on); break;
      case 'adminFactPublished': authView_(b.key); out = publishedFacts_(); break;
      case 'adminFactPublish': out = adminFactPublish(b.key, b.id, b.on); break;
      case 'adminFactDeleted': authView_(b.key); out = deletedFacts_(); break;
      case 'adminFactDelete': out = adminFactDelete(b.key, b.id); break;
      case 'facts': out = publishedFacts_(); break;
      case 'factsClick':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        sheetOf_(CLICK_SHEET, CLICK_HEADERS).appendRow([device, String(b.where || '').slice(0, 20), new Date()]);
        out = true; break;
      case 'adminFactsInterest': out = adminFactsInterest(b.key); break;
      case 'visit':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        sheetOf_(VISIT_SHEET, VISIT_HEADERS).appendRow([device, String(b.page || '').slice(0, 20), new Date()]);
        out = true; break;
      case 'adminTraffic': out = adminTraffic(b.key, b.range); break;
      case 'adminTrafficReset': out = adminTrafficReset(b.key); break;
      case 'adminActivity': out = adminActivity(b.key); break;
      case 'subscribe':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = subscribe_(b.email, b.name, device, b.score); break;
      case 'unsubscribe': out = unsubscribe_(b.token); break;
      case 'analysis':
        if (!device) throw new Error('Не вдалося визначити пристрій.');
        out = analysis_(b.group, device, b.email, b.links); break;
      case 'adminAnalysis': out = adminAnalysis(b.key, b.group, b.id, b.links); break;
      case 'adminAnalyses': out = adminAnalyses(b.key); break;
      case 'adminSubscribers': out = adminSubscribers(b.key); break;
      case 'adminSendStudentLetters': out = adminSendStudentLetters(b.key, b.facts); break;
      case 'adminCandidatesImportBatch': out = adminCandidatesImportBatch(b.key, b.batch, b.list); break;
      case 'newsletterStatus': out = { on: newsletter_().on }; break;
      case 'adminNewsletter': {
        const nl = newsletter_();
        if (authView_(b.key) === 'viewer') nl.email = nl.email ? nl.email.replace(/^(.).*(@.*)$/, '$1•••$2') : '';
        out = nl; break;
      }
      case 'adminWhoami': out = { role: authView_(b.key) }; break;
      case 'adminViewerStatus': auth_(b.key); out = { on: !!PropertiesService.getScriptProperties().getProperty('viewerKey') }; break;
      case 'adminViewerSet': out = adminViewerSet(b.key, b.password); break;
      case 'adminNewsletterSet': out = adminNewsletterSet(b.key, b.on, b.email); break;
      case 'adminCandidateSave': out = adminCandidateSave(b.key, b.id, b.question); break;
      case 'adminCandidatesImport': out = adminCandidatesImport(b.key, b.list); break;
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
  const Q = quiz_();
  return {
    group: group,
    round: meta ? (meta.round || 0) : 0,
    open: isOpen_(meta, 0),
    done: prev ? { score: prev.score, name: prev.name } : null,
    total: Q.length,
    questions: Q.map(function (q, i) {
      return { i: i, text: q.q, options: q.o, styles: q.os || null, kind: q.kind || 'text', img: q.img || null };
    })
  };
}

/* Шукаємо лише в колонці «device» і читаємо тільки знайдені рядки — не всю таблицю результатів. */
function findResult_(group, device) {
  device = String(device || '').trim();
  if (!device) return null;
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return null;
  const col = HEADERS.indexOf('device') + 1;
  const hits = sh.getRange(2, col, last - 1, 1).createTextFinder(device).matchEntireCell(true).findAll();
  for (let i = 0; i < hits.length; i++) {
    const r = sh.getRange(hits[i].getRow(), 1, 1, HEADERS.length).getValues()[0];
    if (r[0] === '') continue;
    const o = rowObj_(r);
    if (o.group === group && o.device === device) return o;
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
  const Q = quiz_();
  const MAX_SCORE = maxScore_(Q);
  if (!answers.length || answers.length > Q.length) throw new Error('Не всі відповіді дійшли. Спробуй ще раз.');

  // Якщо питання додали, поки студент проходив квіз, нові просто не зараховуються.
  let score = 0;
  const clean = Q.map(function (q, i) {
    const n = Number(answers[i]);
    const v = i < answers.length && Number.isInteger(n) && n >= 0 && n < q.o.length ? n : -1;
    if (v === q.c) score += q.p;
    return v;
  });

  // Час на кожну відповідь, у секундах (з точністю до десятої); null — якщо не виміряно.
  const tIn = Array.isArray(payload.times) ? payload.times : [];
  const times = Q.map(function (q, i) {
    const t = Number(tIn[i]);
    return i < tIn.length && tIn[i] !== null && isFinite(t) && t >= 0 ? Math.min(Math.round(t * 10) / 10, 3600) : null;
  });

  const started = toDate_(payload.startedAt);
  const finished = toDate_(payload.finishedAt);
  let duration = Math.round((finished - started) / 1000);
  if (!isFinite(duration) || duration < 0) duration = 0;
  duration = Math.min(duration, 6 * 3600);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Повторне надсилання тієї самої спроби (той самий час початку) повертає вже збережений результат.
    // Нова спроба з цього пристрою замінює попередній результат у групі — у таблиці лишається остання.
    const prev = findResult_(group, device);
    if (prev && started && prev.startedAt && new Date(prev.startedAt).getTime() === started.getTime()) return { score: prev.score, max: MAX_SCORE, repeat: true };
    if (prev) deleteResults_(group, device);
    if (!meta) saveGroupMeta_(group, { open: true, round: 0, createdAt: new Date().toISOString() });
    sheet_().appendRow([
      Utilities.getUuid(), group, name, score, MAX_SCORE, duration,
      started, finished, new Date(), JSON.stringify(clean), device, JSON.stringify(times)
    ]);
  } finally {
    lock.releaseLock();
  }
  return { score: score, max: MAX_SCORE };
}

/** Початок спроби: не більше ATTEMPTS_PER_DAY на день з одного пристрою (день — за Києвом). Пісочниця дашборда без обмеження. */
function start_(group, device) {
  group = normalizeGroup_(group);
  if (group === 'preview') return { ok: true, left: ATTEMPTS_PER_DAY };
  const meta = groups_()[group];
  if (!isOpen_(meta, 0)) throw new Error('Прийом відповідей для цієї групи закрито.');
  const day = Utilities.formatDate(new Date(), 'Europe/Kyiv', 'yyyy-MM-dd');
  const sh = sheetOf_(ATTEMPT_SHEET, ATTEMPT_HEADERS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let used = 0;
    const last = sh.getLastRow();
    if (last >= 2) {
      sh.getRange(2, 1, last - 1, 1).createTextFinder(device).matchEntireCell(true).findAll().forEach(function (h) {
        const r = sh.getRange(h.getRow(), 1, 1, ATTEMPT_HEADERS.length).getValues()[0];
        const d = r[2] instanceof Date ? Utilities.formatDate(r[2], 'Europe/Kyiv', 'yyyy-MM-dd') : String(r[2]).replace(/^'/, '');
        if (String(r[0]) === device && d === day) used++;
      });
    }
    if (used >= ATTEMPTS_PER_DAY) return { ok: false, limit: ATTEMPTS_PER_DAY, left: 0 };
    sh.appendRow([device, group, "'" + day, new Date()]);
    return { ok: true, left: ATTEMPTS_PER_DAY - used - 1 };
  } finally {
    lock.releaseLock();
  }
}

/** Видаляє попередні результати пристрою в групі (знизу вгору, щоб номери рядків не зсувались). */
function deleteResults_(group, device) {
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return;
  const col = HEADERS.indexOf('device') + 1;
  const rows = sh.getRange(2, col, last - 1, 1).createTextFinder(device).matchEntireCell(true).findAll().map(function (h) { return h.getRow(); });
  rows.sort(function (a, b) { return b - a; }).forEach(function (row) {
    const r = sh.getRange(row, 1, 1, HEADERS.length).getValues()[0];
    if (String(r[1]) === group && String(r[10]) === device) sh.deleteRow(row);
  });
}

/* ───────────── Для дашборду ───────────── */

function adminOverview(key) {
  authView_(key);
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
    max: maxScore_(quiz_()),
    total: quiz_().length
  };
}

/** Ключ відповідей для вкладки «Квіз» дашборду. */
/** Лише для дашборда: рівень дизайнера й довірене джерело для кожного з питань QUIZ (за порядком). Студентам не віддається. */
const QUIZ_META = [
  ["switcher", ""],
  ["switcher", ""],
  ["junior", "Книжки"],
  ["switcher", ""],
  ["switcher", ""],
  ["junior", ""],
  ["switcher", ""],
  ["junior", ""],
  ["switcher", "Butterick"],
  ["junior", "Butterick"],
  ["junior", "Butterick"],
  ["middle", "Книжки"],
  ["junior", "Книжки"],
  ["middle", ""],
  ["junior", "Laws of UX"],
  ["middle", ""],
  ["switcher", "NN/g"],
  ["middle", "NN/g"],
  ["junior", "Design Council"],
  ["senior", ""],
  ["senior", ""],
  ["middle", ""],
  ["middle", ""],
  ["middle", ""],
  ["senior", "IxDF"],
  ["junior", ""],
  ["junior", "Книжки"],
  ["middle", ""],
  ["senior", ""],
  ["middle", ""],
  ["junior", ""],
  ["junior", "NN/g"],
  ["senior", ""],
  ["senior", "IxDF"],
  ["switcher", ""],
  ["middle", ""]
];

function adminQuiz(key) {
  authView_(key);
  const Q = quiz_();
  return {
    max: maxScore_(Q),
    questions: Q.map(function (q, i) {
      const m = q.extraId ? [q.level || '', q.source || ''] : (QUIZ_META[i] || ['', '']);
      return { i: i, text: q.q, options: q.o, styles: q.os || null, kind: q.kind || 'text', img: q.img || null, correct: q.c, points: q.p, added: !!q.extraId, level: m[0], source: m[1] };
    })
  };
}

function adminGroup(key, group) {
  authView_(key);
  group = normalizeGroup_(group);
  const meta = groups_()[group] || { open: true, round: 0 };
  const rows = readRows_().filter(function (r) { return r.group === group; });

  const Q = quiz_();
  const stats = Q.map(function (q, i) {
    return { i: i, text: q.q, points: q.p, answer: q.o[q.c], correct: 0, incorrect: 0 };
  });
  rows.forEach(function (r) {
    r.answers.forEach(function (a, i) {
      if (!stats[i]) return;
      if (a === Q[i].c) stats[i].correct++; else stats[i].incorrect++;
    });
  });

  return {
    group: group,
    open: isOpen_(meta, 0),
    closesAt: isOpen_(meta, 0) && meta.closesAt ? meta.closesAt : null,
    max: maxScore_(Q),
    participants: rows.map(function (r) {
      return {
        id: r.id, name: r.name, score: r.score, durationSec: r.durationSec, finishedAt: r.finishedAt,
        // відповіді по питаннях: [1 — правильно / 0 — ні / -1 — без відповіді, текст обраного варіанту, секунд на відповідь або null]
        ans: Q.map(function (q, i) {
          const a = r.answers[i];
          const t = typeof r.times[i] === 'number' ? r.times[i] : null;
          if (!Number.isInteger(a) || a < 0 || a >= q.o.length) return [-1, '', t];
          return [a === q.c ? 1 : 0, String(q.o[a]).slice(0, 120), t];
        })
      };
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

/* ───────────── Нові питання (кандидати) ───────────── */

function candRows_() {
  return readSheet_(CAND_SHEET, CAND_HEADERS).map(function (r) {
    return { id: String(r[0]), text: String(r[1]), options: parseJson_(r[2], []).map(capFirst_), correct: Number(r[3]) || 0,
      points: Number(r[4]) || 1, topic: String(r[5] || ''), source: String(r[6] || ''), level: levelOf_(r[7], r[4]) };
  }).filter(function (c) { return c.id && c.text; });
}

function adminCandidates(key) {
  authView_(key);
  return candRows_();
}

/** Переносить питання з «Нових» у квіз з обраною кількістю балів (1–3). */
function adminCandidateAdd(key, id, points) {
  auth_(key);
  const p = Math.round(Number(points));
  if (!(p >= 1 && p <= 3)) throw new Error('Бали мають бути від 1 до 3.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const c = candRows_().filter(function (x) { return x.id === String(id); })[0];
    if (!c) throw new Error('Питання не знайдено. Онови сторінку.');
    validateQuestion_(c);
    sheetOf_(EXTRA_SHEET, EXTRA_HEADERS).appendRow([c.id, c.text, JSON.stringify(c.options), c.correct, p, new Date(), c.level || '', c.source || '']);
    dropQuizCache_();
    deleteById_(CAND_SHEET, CAND_HEADERS, c.id);
  } finally {
    lock.releaseLock();
  }
  return { total: quiz_().length, max: maxScore_(quiz_()) };
}

/** Факти: id обраних (самі факти лежать у data/facts.json на сайті). */
function adminFactFavs(key) {
  authView_(key);
  return readSheet_(FAV_SHEET, FAV_HEADERS).map(function (r) { return String(r[0]); });
}

/** Додає факт в обрані (on = true) або прибирає з них. */
function adminFactFav(key, id, on) {
  auth_(key);
  id = String(id || '');
  if (!/^fact-\d+$/.test(id)) throw new Error('Невідомий факт.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const has = readSheet_(FAV_SHEET, FAV_HEADERS).some(function (r) { return String(r[0]) === id; });
    if (on && !has) sheetOf_(FAV_SHEET, FAV_HEADERS).appendRow([id, new Date()]);
    if (!on && has) deleteById_(FAV_SHEET, FAV_HEADERS, id);
  } finally {
    lock.releaseLock();
  }
  return adminFactFavs(key);
}

/** Розсилка фан-фактів: чи увімкнена і на яку пошту (зберігається у властивостях скрипта, не в коді). */
function newsletter_() {
  const pr = PropertiesService.getScriptProperties();
  return { on: pr.getProperty('newsletterOn') !== 'false', email: pr.getProperty('newsletterEmail') || '' };
}

function adminNewsletterSet(key, on, email) {
  auth_(key);
  const pr = PropertiesService.getScriptProperties();
  if (typeof on === 'boolean') pr.setProperty('newsletterOn', String(on));
  if (email !== undefined) {
    email = String(email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Невірна адреса пошти.');
    pr.setProperty('newsletterEmail', email);
  }
  return newsletter_();
}

/** Студент сам лишає пошту після квізу. Одна пошта — один рядок; повторна підписка просто оновлює дані. */
function subscribe_(email, name, device, score) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) throw new Error('Схоже, в адресі помилка. Перевір її, будь ласка.');
  name = String(name || '').trim().slice(0, 60);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheetOf_(SUB_SHEET, SUB_HEADERS);
    const rows = readSheet_(SUB_SHEET, SUB_HEADERS);
    const i = rows.findIndex(function (r) { return String(r[1]).toLowerCase() === email; });
    const token = i >= 0 ? String(rows[i][0]) : Utilities.getUuid();
    const row = [token, email, name, device, Number(score) || 0, new Date(), 'active', ''];
    if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return true;
}

/** Розбір тесту на пошту: неправильні відповіді з правильними й джерелами, потім правильні, але «довгі»
 *  (час > SLOW_RATIO × середній час правильних). Результат шукаємо за пристроєм — чужий розбір замовити не можна.
 *  links — {індекс питання: [[назва, url], …]} із data/sources.json сайту; беремо лише https-посилання на довірені джерела. */
function analysis_(groupIn, device, email, links) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) throw new Error('Схоже, в адресі помилка. Перевір її, будь ласка.');
  const group = normalizeGroup_(groupIn);
  const r = findResult_(group, device);
  if (!r) throw new Error('Не знайшли твій результат. Спершу пройди квіз.');
  const A = analysisData_(r, links);
  const wrong = A.wrong, slow = A.slow, avg = A.avg, Q = A.Q;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheetOf_(AN_SHEET, AN_HEADERS);
    const rows = readSheet_(AN_SHEET, AN_HEADERS);
    if (rows.some(function (x) { return String(x[0]) === r.id; })) throw new Error('Розбір цього проходження вже надіслано — зазирни в пошту (і в «Спам»).');
    const dayAgo = Date.now() - 24 * 3600 * 1000;
    if (rows.filter(function (x) { return String(x[1]).toLowerCase() === email && new Date(x[3]).getTime() > dayAgo; }).length >= 3) throw new Error('На цю адресу сьогодні вже надіслали кілька розборів. Спробуй завтра.');
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Сьогодні ліміт листів вичерпано. Спробуй завтра.');
    const first = String(r.name || '').trim().split(/\s+/)[0] || '';
    const name = first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
    MailApp.sendEmail({
      to: email,
      subject: (name ? name + ', ' : '') + 'розбір твого квізу',
      htmlBody: analysisLetter_({ name: name, score: r.score, max: maxScore_(Q), total: Q.length, wrong: wrong, slow: slow, avg: avg }),
      name: 'Design Quiz'
    });
    sh.appendRow([r.id, email, r.name, new Date(), wrong.length, slow.length]);
  } finally {
    lock.releaseLock();
  }
  return { sent: true, wrong: wrong.length, slow: slow.length };
}

/** Дані для розбору: неправильні відповіді й правильні, але «довгі». */
function analysisData_(r, links) {
  const Q = quiz_();
  const safeLinks = function (i) {
    const arr = links && Array.isArray(links[i]) ? links[i] : [];
    return arr.slice(0, 3).map(function (l) {
      const t = String((l && l[0]) || '').slice(0, 120), u = String((l && l[1]) || '').slice(0, 300);
      const m = /^https:\/\/([^\/?#]+)(?:[\/?#]|$)/i.exec(u);
      if (!t || !m) return null;
      const host = m[1].toLowerCase();
      const ok = TRUSTED_HOSTS.some(function (h) { return host === h || host.slice(-(h.length + 1)) === '.' + h; });
      return ok ? [t, u] : null;
    }).filter(Boolean);
  };
  const times = Array.isArray(r.times) ? r.times : [];
  const correctT = [];
  Q.forEach(function (q, i) { const t = times[i]; if (r.answers[i] === q.c && typeof t === 'number' && t > 0) correctT.push(t); });
  const avg = correctT.length ? correctT.reduce(function (a, b) { return a + b; }, 0) / correctT.length : 0;
  const wrong = [], slow = [];
  Q.forEach(function (q, i) {
    const a = r.answers[i];
    const text = q.kind === 'image' ? q.q + ' (питання з зображенням)' : q.q;
    if (a !== q.c) {
      wrong.push({ n: i + 1, text: text, yours: Number.isInteger(a) && a >= 0 && a < q.o.length ? String(q.o[a]) : '', right: String(q.o[q.c]), links: safeLinks(i) });
    } else if (avg > 0 && typeof times[i] === 'number' && times[i] > avg * SLOW_RATIO) {
      slow.push({ n: i + 1, text: text, right: String(q.o[q.c]), t: times[i], links: safeLinks(i) });
    }
  });
  slow.sort(function (a, b) { return b.t - a.t; });
  return { Q: Q, wrong: wrong, slow: slow, avg: avg };
}

/** Власник: надіслати собі розбір будь-якого проходження (перегляд листа). Лише на OWNER_EMAIL. */
function adminAnalysis(key, groupIn, id, links) {
  auth_(key);
  const group = normalizeGroup_(groupIn);
  const r = readRows_().filter(function (x) { return x.group === group && x.id === String(id || ''); })[0];
  if (!r) throw new Error('Не знайшли це проходження.');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Сьогодні ліміт листів вичерпано.');
  const A = analysisData_(r, links);
  const first = String(r.name || '').trim().split(/\s+/)[0] || '';
  const name = first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: (name ? name + ', ' : '') + 'розбір твого квізу',
    htmlBody: analysisLetter_({ name: name, score: r.score, max: maxScore_(A.Q), total: A.Q.length, wrong: A.wrong, slow: A.slow, avg: A.avg }),
    name: 'Design Quiz'
  });
  return { sent: true, to: OWNER_EMAIL, wrong: A.wrong.length, slow: A.slow.length };
}

/** Хто отримав розбір: список з аркуша «Розбори», нові згори. Для входу на перегляд пошта прихована. */
function adminAnalyses(key) {
  const viewer = authView_(key) === 'viewer';
  const mask = function (m) { return String(m || '').replace(/^(.).*(@.*)$/, '$1•••$2'); };
  const rows = readSheet_(AN_SHEET, AN_HEADERS).map(function (r) {
    const at = r[3] instanceof Date ? r[3].toISOString() : String(r[3] || '');
    return { email: viewer ? mask(r[1]) : String(r[1] || ''), name: String(r[2] || ''), sentAt: at, wrong: Number(r[4]) || 0, slow: Number(r[5]) || 0 };
  }).filter(function (x) { return x.email; });
  rows.sort(function (a, b) { return String(b.sentAt).localeCompare(String(a.sentAt)); });
  const uniq = {};
  rows.forEach(function (x) { uniq[x.email.toLowerCase()] = 1; });
  return { list: rows, people: Object.keys(uniq).length };
}

/** Верстка листа з розбором — у стилі листа студентам. */
function analysisLetter_(d) {
  const SITE = 'https://olex-world.github.io/design-quiz/';
  const OR = '#DC5D3E', GR = 'linear-gradient(45deg,#E79263,#D22718)';
  const F = "'Onest','Helvetica Neue',Helvetica,Arial,sans-serif", M = "'JetBrains Mono',Menlo,Consolas,monospace";
  const INK = '#21201C', MU = '#63635E', LN = '#DAD9D6', BG = '#F1F0EF', RED = '#B42318', GRN = '#067647';
  const e = function (x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  const mmss = function (t) { t = Math.max(1, Math.round(t)); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); };
  const meta = function (parts) { return '<div style="font:500 12px/1.4 ' + M + ';color:' + MU + ';margin:0 0 8px;">' + parts.filter(Boolean).map(e).join(' &middot; ') + '</div>'; };
  const card = function (inner) { return '<tr><td style="padding:0 0 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fff;border:1px solid ' + LN + ';border-radius:16px;"><tr><td style="padding:18px 20px;">' + inner + '</td></tr></table></td></tr>'; };
  const heading = function (t, sub) { return '<tr><td style="padding:18px 4px 10px;"><div style="font:800 22px/1.2 ' + F + ';color:' + INK + ';">' + e(t) + '</div>' + (sub ? '<div style="font:400 14px/1.5 ' + F + ';color:' + MU + ';margin-top:4px;">' + e(sub) + '</div>' : '') + '</td></tr>'; };
  const srcs = function (ls) {
    if (!ls || !ls.length) return '';
    return '<div style="margin-top:12px;padding-top:10px;border-top:1px solid ' + LN + ';"><div style="font:600 11px/1.4 ' + M + ';color:' + MU + ';text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px;">Що почитати</div>' +
      ls.map(function (l) { return '<div style="padding:2px 0;"><a href="' + e(l[1]) + '" style="font:400 14px/1.45 ' + F + ';color:' + INK + ';text-decoration:underline;">' + e(l[0]) + '</a></div>'; }).join('') + '</div>';
  };
  const q = function (x) { return '<div style="font:600 16px/1.4 ' + F + ';color:' + INK + ';margin:0 0 10px;">' + e(x) + '</div>'; };
  const line = function (label, val, col) { return '<div style="font:400 15px/1.5 ' + F + ';color:' + INK + ';margin:2px 0;"><span style="color:' + MU + ';">' + e(label) + '</span> <b style="color:' + col + ';">' + e(val) + '</b></div>'; };
  let rows = card(meta(['твій результат']) + '<div style="font:800 40px/1 ' + F + ';color:' + OR + ';">' + e(d.score) + '<span style="font:500 18px/1 ' + F + ';color:' + INK + ';"> з ' + e(d.max) + '</span></div>' +
    '<div style="font:400 14px/1.5 ' + F + ';color:' + MU + ';margin-top:8px;">Помилок: ' + d.wrong.length + ' з ' + d.total + (d.avg ? ' · середній час на правильну відповідь ' + mmss(d.avg) : '') + '</div>');
  if (d.wrong.length) {
    rows += heading('Де варто розібратися', 'Питання, на які відповідь була неправильною, — з правильною відповіддю й матеріалами.');
    d.wrong.forEach(function (w) {
      rows += card(q(w.text) + line('Твоя відповідь:', w.yours || 'без відповіді', RED) + line('Правильна:', w.right, GRN) + srcs(w.links));
    });
  } else {
    rows += card('<div style="font:600 16px/1.5 ' + F + ';color:' + INK + ';">Жодної помилки — чисто! 🔥</div>');
  }
  if (d.slow.length) {
    rows += heading('Що підтягнути', 'Тут відповідь правильна, але на неї пішло помітно більше часу, ніж зазвичай (більше ніж на 35% довше за середній час правильних відповідей). Варто освіжити тему, щоб наступного разу відповідати впевнено.');
    d.slow.forEach(function (w) {
      rows += card(meta(['твій час ' + mmss(w.t), 'середній ' + mmss(d.avg)]) + q(w.text) + line('Правильна відповідь:', w.right, GRN) + srcs(w.links));
    });
  }
  rows += '<tr><td style="padding:12px 4px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="' + OR + '" style="border-radius:999px;background:' + OR + ';background-image:' + GR + ';"><a href="' + SITE + 'facts.html" style="display:inline-block;padding:15px 28px;font:600 16px/1 ' + F + ';color:#fff;text-decoration:none;border-radius:999px;">Почитати Фан Фактс &rarr;</a></td></tr></table></td></tr>';
  const hello = d.name ? e(d.name) + ', привіт!' : 'Привіт!';
  return '<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:' + BG + ';"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + BG + ';"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">' +
    '<tr><td bgcolor="' + OR + '" style="background:' + OR + ';background-image:' + GR + ';border-radius:20px;padding:28px 28px 26px;"><div style="font:500 12px/1 ' + M + ';color:#FFE4D6;margin:0 0 12px;">design quiz · розбір</div><div style="font:800 32px/1.05 ' + F + ';color:#fff;">' + hello + '</div></td></tr>' +
    '<tr><td style="padding:22px 4px 8px;font:400 16px/1.55 ' + F + ';color:' + INK + ';">Ось розбір твого проходження: спершу питання з помилками, потім ті, де відповідь правильна, але далася нелегко. До кожного — матеріали, щоб закрити прогалини.</td></tr>' +
    rows +
    '<tr><td style="padding:20px 4px 0;font:400 12px/1.6 ' + F + ';color:' + MU + ';">Лист прийшов один раз, бо цю адресу вказали на фінальному екрані квізу. Ми нікуди її не підписували.</td></tr>' +
    '</table></td></tr></table></body></html>';
}

/** Відписка за посиланням з листа. */
function unsubscribe_(token) {
  token = String(token || '');
  const rows = readSheet_(SUB_SHEET, SUB_HEADERS);
  const i = rows.findIndex(function (r) { return String(r[0]) === token; });
  if (i < 0) return false;
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SUB_SHEET).getRange(i + 2, 7).setValue('unsubscribed');
  return true;
}

function adminSubscribers(key) {
  authView_(key);
  const rows = readSheet_(SUB_SHEET, SUB_HEADERS);
  return {
    active: rows.filter(function (r) { return r[6] === 'active'; }).length,
    total: rows.length,
    pending: rows.filter(function (r) { return r[6] === 'active' && !r[7]; }).length,
    lastSent: PropertiesService.getScriptProperties().getProperty('lastStudentSend') || null
  };
}

/** Лист студентам, які підписались і ще не отримували листа. Запускається кнопкою в дашборді.
 *  facts — до 3 фан-фактів, які передає дашборд (із сайту). Надсилає з пошти власника таблиці. */
function adminSendStudentLetters(key, facts) {
  auth_(key);
  facts = (Array.isArray(facts) ? facts : []).slice(0, 3).map(function (f) {
    return { text: String(f.text || '').slice(0, 400), topic: String(f.topic || '').slice(0, 40), source: String(f.source || '').slice(0, 40) };
  });
  // питання, на якому найчастіше помилялись (серед тих, де є щонайменше 3 відповіді)
  const Q = quiz_();
  const st = Q.map(function () { return { ok: 0, all: 0 }; });
  readRows_().forEach(function (r) {
    r.answers.forEach(function (a, i) { if (!st[i]) return; st[i].all++; if (a === Q[i].c) st[i].ok++; });
  });
  let hard = null, worst = 2;
  st.forEach(function (x, i) {
    if (x.all < 3 || Q[i].kind === 'image' || Q[i].kind === 'glyph') return;
    const rate = x.ok / x.all;
    if (rate < worst) { worst = rate; hard = { text: Q[i].q, answer: Q[i].o[Q[i].c], why: Math.round(rate * 100) + '% відповіли правильно.' }; }
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let sent = 0;
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SUB_SHEET);
    if (!sh) return { sent: 0 };
    const rows = readSheet_(SUB_SHEET, SUB_HEADERS);
    rows.forEach(function (r, i) {
      if (r[6] !== 'active' || r[7]) return;
      if (MailApp.getRemainingDailyQuota() < 1) return;
      const first = String(r[2] || '').trim().split(/\s+/)[0] || '';
      const name = first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
      MailApp.sendEmail({
        to: String(r[1]),
        subject: (name ? name + ', ' : '') + 'твій розбір квізу 😈',
        htmlBody: studentLetter_({ name: name, score: Number(r[4]) || 0, token: String(r[0]), hard: hard, facts: facts }),
        name: 'Design Quiz'
      });
      sh.getRange(i + 2, 8).setValue(new Date());
      sent++;
    });
    PropertiesService.getScriptProperties().setProperty('lastStudentSend', new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
  return { sent: sent };
}

/** Верстка листа студенту — та сама, що emails/render.py student. */
function studentLetter_(d) {
  const SITE = 'https://olex-world.github.io/design-quiz/';
  const OR = '#DC5D3E', GR = 'linear-gradient(45deg,#E79263,#D22718)';
  const F = "'Onest','Helvetica Neue',Helvetica,Arial,sans-serif", M = "'JetBrains Mono',Menlo,Consolas,monospace";
  const INK = '#21201C', MU = '#63635E', LN = '#DAD9D6', BG = '#F1F0EF';
  const e = function (x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  const meta = function (parts) { return '<div style="font:500 12px/1.4 ' + M + ';color:' + MU + ';margin:0 0 8px;">' + parts.filter(Boolean).map(e).join(' &middot; ') + '</div>'; };
  const card = function (inner) { return '<tr><td style="padding:0 0 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fff;border:1px solid ' + LN + ';border-radius:16px;"><tr><td style="padding:18px 20px;">' + inner + '</td></tr></table></td></tr>'; };
  const n = d.score, a = Math.abs(n) % 100, b = a % 10;
  const word = (a > 10 && a < 20) ? 'балів' : b === 1 ? 'бал' : (b >= 2 && b <= 4) ? 'бали' : 'балів';
  let rows = card(meta(['твій результат']) + '<div style="font:800 44px/1 ' + F + ';color:' + OR + ';">' + e(n) + '<span style="font:500 18px/1 ' + F + ';color:' + INK + ';"> ' + word + '</span></div>');
  if (d.hard) rows += card(meta(['питання, на якому спіткнулась більшість']) + '<div style="font:600 16px/1.4 ' + F + ';color:' + INK + ';margin:0 0 6px;">' + e(d.hard.text) + '</div><div style="font:400 15px/1.5 ' + F + ';color:' + INK + ';">Правильна відповідь: <b>' + e(d.hard.answer) + '</b>. ' + e(d.hard.why) + '</div>');
  (d.facts || []).forEach(function (f) { rows += card(meta(['фан факт', f.topic, f.source !== f.topic ? f.source : '']) + '<div style="font:500 16px/1.5 ' + F + ';color:' + INK + ';">' + e(f.text) + '</div>'); });
  rows += '<tr><td style="padding:12px 4px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="' + OR + '" style="border-radius:999px;background:' + OR + ';background-image:' + GR + ';"><a href="' + SITE + '" style="display:inline-block;padding:15px 28px;font:600 16px/1 ' + F + ';color:#fff;text-decoration:none;border-radius:999px;">Пройти квіз ще раз &rarr;</a></td></tr></table></td></tr>';
  const hello = d.name ? e(d.name) + ', привіт!' : 'Привіт!';
  const unsub = SITE + 'index.html?unsubscribe=' + encodeURIComponent(d.token);
  return '<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:' + BG + ';"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + BG + ';"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">' +
    '<tr><td style="padding:0 4px 16px;font:800 16px/1 ' + F + ';color:' + INK + ';">projector.</td></tr>' +
    '<tr><td bgcolor="' + OR + '" style="background:' + OR + ';background-image:' + GR + ';border-radius:20px;padding:28px 28px 26px;"><div style="font:500 12px/1 ' + M + ';color:#FFE4D6;margin:0 0 12px;">design quiz</div><div style="font:800 32px/1.05 ' + F + ';color:#fff;">' + hello + '</div></td></tr>' +
    '<tr><td style="padding:22px 4px 18px;font:400 16px/1.55 ' + F + ';color:' + INK + ';">Дякую, що почілили разом на квізі 😈 Тримай коротку добірку: твій результат, питання, яке підступно заплутало майже всіх, і кілька фан-фактів, щоб було що розповісти на наступній парі.</td></tr>' +
    rows +
    '<tr><td style="padding:20px 4px 0;font:400 12px/1.6 ' + F + ';color:' + MU + ';">Лист прийшов, бо після квізу цю адресу вказали для розбору. <a href="' + unsub + '" style="color:' + MU + ';">Відписатися</a> — один клік, без питань.</td></tr>' +
    '</table></td></tr></table></body></html>';
}

/** Щотижнева партія питань із репозиторію: імпортується лише раз, навіть якщо частину питань потім видалили. */
function adminCandidatesImportBatch(key, batch, list) {
  auth_(key);
  batch = String(batch || '');
  if (!/^[\w-]{4,40}$/.test(batch)) throw new Error('Невідома партія питань.');
  const pr = PropertiesService.getScriptProperties();
  const done = JSON.parse(pr.getProperty('importedBatches') || '[]');
  if (done.indexOf(batch) >= 0) return 0;
  const n = adminCandidatesImport(key, list);
  done.push(batch);
  pr.setProperty('importedBatches', JSON.stringify(done));
  return n;
}

/** Скільки разів студенти тиснули на «Фан Фактс» і скільки різних людей (пристроїв) це були. */
function adminFactsInterest(key) {
  authView_(key);
  const rows = readSheet_(CLICK_SHEET, CLICK_HEADERS);
  const people = {};
  rows.forEach(function (r) { people[String(r[0])] = true; });
  return { clicks: rows.length, people: Object.keys(people).length };
}

/** Трафік сторінок студента за період: візити й унікальні пристрої. */
function adminTraffic(key, range) {
  authView_(key);
  const DAYS = { day: 1, week: 7, month: 30, half: 182, year: 365 };
  const days = DAYS[range] || 1;
  const resetAt = Number(PropertiesService.getScriptProperties().getProperty('trafficResetAt') || 0);
  const from = Math.max(Date.now() - days * 24 * 60 * 60 * 1000, resetAt);
  const all = readSheet_(VISIT_SHEET, VISIT_HEADERS);
  const count = function (rows) {
    const people = {};
    rows.forEach(function (r) { people[String(r[0])] = true; });
    return { visits: rows.length, visitors: Object.keys(people).length };
  };
  const cur = count(all.filter(function (r) {
    const t = r[2] instanceof Date ? r[2].getTime() : Date.parse(r[2]);
    return t >= from;
  }));
  // «За весь час» не скидається ніколи: рахуємо всі рядки аркуша.
  const total = count(all);
  return { range: range, visits: cur.visits, visitors: cur.visitors, totalVisits: total.visits, totalVisitors: total.visitors, resetAt: resetAt ? new Date(resetAt).toISOString() : null };
}

/** Активність за днями (за Києвом): { 'yyyy-MM-dd': [індекси пристроїв] } — для DAU/WAU/MAU і когорт. */
function adminActivity(key) {
  authView_(key);
  const idx = {}; let n = 0; const days = {};
  readSheet_(VISIT_SHEET, VISIT_HEADERS).forEach(function (r) {
    const d = r[2] instanceof Date ? r[2] : new Date(r[2]);
    if (isNaN(d)) return;
    const dev = String(r[0]); if (!(dev in idx)) idx[dev] = n++;
    const k = Utilities.formatDate(d, 'Europe/Kyiv', 'yyyy-MM-dd');
    (days[k] = days[k] || {})[idx[dev]] = 1;
  });
  const out = {};
  Object.keys(days).forEach(function (k) { out[k] = Object.keys(days[k]).map(Number); });
  return { devices: n, days: out };
}

/** Скидає лічильник трафіку групи до нуля. Самі записи не видаляються — «за весь час» лишається. */
function adminTrafficReset(key) {
  auth_(key);
  PropertiesService.getScriptProperties().setProperty('trafficResetAt', String(Date.now()));
  return true;
}

/** id видалених фактів — вони більше ніде не показуються. */
function deletedFacts_() {
  return readSheet_(DEL_SHEET, DEL_HEADERS).map(function (r) { return String(r[0]); });
}

/** Видаляє факт: ховає його в дашборді, знімає з обраного й з публікації. */
function adminFactDelete(key, id) {
  auth_(key);
  id = String(id || '');
  if (!/^fact-\d+$/.test(id)) throw new Error('Невідомий факт.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (deletedFacts_().indexOf(id) < 0) sheetOf_(DEL_SHEET, DEL_HEADERS).appendRow([id, new Date()]);
    if (readSheet_(FAV_SHEET, FAV_HEADERS).some(function (r) { return String(r[0]) === id; })) deleteById_(FAV_SHEET, FAV_HEADERS, id);
    if (readSheet_(PUB_SHEET, PUB_HEADERS).some(function (r) { return String(r[0]) === id; })) deleteById_(PUB_SHEET, PUB_HEADERS, id);
  } finally {
    lock.releaseLock();
  }
  return deletedFacts_();
}

/** Опубліковані факти для студентів: id, найновіші першими. */
function publishedFacts_() {
  const del = deletedFacts_();
  return readSheet_(PUB_SHEET, PUB_HEADERS)
    .filter(function (r) { return del.indexOf(String(r[0])) < 0; })
    .map(function (r) { return { id: String(r[0]), at: new Date(r[1]).getTime() || 0 }; })
    .sort(function (a, b) { return b.at - a.at; })
    .map(function (r) { return r.id; });
}

/** Публікує факт на сторінці «Фан Фактс» для студентів (on = true) або знімає з неї. */
function adminFactPublish(key, id, on) {
  auth_(key);
  id = String(id || '');
  if (!/^fact-\d+$/.test(id)) throw new Error('Невідомий факт.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const has = readSheet_(PUB_SHEET, PUB_HEADERS).some(function (r) { return String(r[0]) === id; });
    if (on && !has) sheetOf_(PUB_SHEET, PUB_HEADERS).appendRow([id, new Date()]);
    if (!on && has) deleteById_(PUB_SHEET, PUB_HEADERS, id);
  } finally {
    lock.releaseLock();
  }
  return publishedFacts_();
}

/** Видаляє питання з «Нових» назавжди. */
function adminCandidateDelete(key, id) {
  auth_(key);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (!deleteById_(CAND_SHEET, CAND_HEADERS, String(id))) throw new Error('Питання не знайдено. Онови сторінку.');
  } finally {
    lock.releaseLock();
  }
  return true;
}

/** Зберігає відредаговане формулювання питання й відповідей. */
function adminCandidateSave(key, id, q) {
  auth_(key);
  q = q || {};
  const c = {
    text: String(q.text || '').replace(/\s+/g, ' ').trim().slice(0, 400),
    options: (Array.isArray(q.options) ? q.options : []).map(function (o) { return String(o || '').replace(/\s+/g, ' ').trim().slice(0, 200); }).filter(String),
    correct: Number(q.correct),
    level: q.level
  };
  validateQuestion_(c);
  const sh = sheetOf_(CAND_SHEET, CAND_HEADERS);
  const last = sh.getLastRow();
  if (last < 2) throw new Error('Питання не знайдено.');
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      sh.getRange(i + 2, 2, 1, 3).setValues([[c.text, JSON.stringify(c.options), c.correct]]);
      if (c.level !== undefined) { ensureLevelHeader_(sh); sh.getRange(i + 2, 8).setValue(levelOf_(c.level)); }
      return candRows_().filter(function (x) { return x.id === String(id); })[0];
    }
  }
  throw new Error('Питання не знайдено. Онови сторінку.');
}

function ensureLevelHeader_(sh) {
  if (String(sh.getRange(1, 8).getValue()) !== 'level') sh.getRange(1, 8).setValue('level').setFontWeight('bold');
}

/** Рівні для кількох питань одразу: map = { id: 'switcher'|'junior'|'middle'|'senior' }. */
function adminCandidateLevels(key, map) {
  auth_(key);
  map = map || {};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CAND_SHEET);
  if (!sh || sh.getLastRow() < 2) return 0;
  ensureLevelHeader_(sh);
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  const cur = sh.getRange(2, 8, ids.length, 1).getValues();
  let n = 0;
  ids.forEach(function (r, i) {
    const lv = map[String(r[0])];
    if (lv && LEVELS.indexOf(lv) >= 0) { cur[i][0] = lv; n++; }
  });
  sh.getRange(2, 8, ids.length, 1).setValues(cur);
  return n;
}

/** Додає пачку кандидатів (для початкового наповнення з банку питань). Повтори за id пропускає. */
function adminCandidatesImport(key, list) {
  auth_(key);
  const have = {};
  candRows_().forEach(function (c) { have[c.id] = true; });
  readSheet_(EXTRA_SHEET, EXTRA_HEADERS).forEach(function (r) { have[String(r[0])] = true; });
  const sh = sheetOf_(CAND_SHEET, CAND_HEADERS);
  let added = 0;
  (Array.isArray(list) ? list : []).forEach(function (c) {
    if (!c || !c.id || have[c.id]) return;
    validateQuestion_(c);
    sh.appendRow([String(c.id), c.text, JSON.stringify(c.options), Number(c.correct), Number(c.points) || 1, c.topic || '', c.source || '', levelOf_(c.level, c.points)]);
    have[c.id] = true; added++;
  });
  return added;
}

function capFirst_(t) { t = String(t).trim(); return t.charAt(0).toUpperCase() + t.slice(1); }

function validateQuestion_(c) {
  if (!c.text) throw new Error('Питання не може бути порожнім.');
  if (!Array.isArray(c.options) || c.options.length < 3) throw new Error('Потрібно щонайменше 3 варіанти відповіді.');
  if (!(Number.isInteger(c.correct) && c.correct >= 0 && c.correct < c.options.length)) throw new Error('Познач одну правильну відповідь.');
}

/* ───────────── Службове ───────────── */

function sheetOf_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('@');
  }
  return sh;
}

function readSheet_(name, headers) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return [];
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, headers.length).getValues().filter(function (r) { return r[0] !== ''; });
}

function deleteById_(name, headers, id) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return false;
  const last = sh.getLastRow();
  if (last < 2) return false;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === id) { sh.deleteRow(i + 2); return true; }
  }
  return false;
}

function parseJson_(v, fallback) {
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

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

/* Два входи в дашборд: власник (ADMIN_KEY) і перегляд (пароль у властивостях скрипта, задає власник із дашборда). */
function role_(key) {
  if (!key) return null;
  key = String(key);
  if (key === ADMIN_KEY) return 'owner';
  const v = PropertiesService.getScriptProperties().getProperty('viewerKey');
  return v && key === v ? 'viewer' : null;
}

/** Лише власник: усе, що щось змінює. */
function auth_(key) {
  const r = role_(key);
  if (r === 'owner') return r;
  if (r === 'viewer') throw new Error('У тебе доступ лише на перегляд.');
  Utilities.sleep(800); // гальмуємо підбір ключа
  throw new Error('Невірний пароль.');
}

/** Власник або перегляд: усе, що тільки читає. Повертає роль. */
function authView_(key) {
  const r = role_(key);
  if (r) return r;
  Utilities.sleep(800);
  throw new Error('Невірний пароль.');
}

/** Власник задає або вимикає пароль для перегляду. Порожній пароль — вимкнути доступ. */
function adminViewerSet(key, password) {
  auth_(key);
  const pr = PropertiesService.getScriptProperties();
  const pw = String(password || '').trim();
  if (!pw) { pr.deleteProperty('viewerKey'); return { on: false }; }
  if (pw.length < 8) throw new Error('Пароль має бути щонайменше з 8 символів.');
  if (pw === ADMIN_KEY) throw new Error('Пароль для перегляду не може збігатися з твоїм.');
  pr.setProperty('viewerKey', pw);
  return { on: true };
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
  // Старі таблиці: дописати заголовок нової колонки «times».
  const hc = sh.getRange(1, HEADERS.length);
  if (hc.getValue() === '') hc.setValue(HEADERS[HEADERS.length - 1]).setFontWeight('bold');
  return sh;
}

function readRows_() {
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEADERS.length).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(rowObj_);
}
function rowObj_(r) {
  let answers = [];
  try { answers = JSON.parse(r[9] || '[]'); } catch (err) { answers = []; }
  let times = [];
  try { times = JSON.parse(r[11] || '[]'); } catch (err) { times = []; }
  return {
    id: String(r[0]),
    group: String(r[1]),
    name: String(r[2]),
    score: Number(r[3]) || 0,
    durationSec: Number(r[5]) || 0,
    startedAt: r[6] instanceof Date ? r[6].toISOString() : String(r[6] || ''),
    finishedAt: r[7] instanceof Date ? r[7].toISOString() : String(r[7] || ''),
    answers: answers,
    times: Array.isArray(times) ? times : [],
    device: String(r[10] || '').trim()
  };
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
  Logger.log('Готово. Максимум балів: ' + maxScore_(quiz_()) + ', питань: ' + quiz_().length);
}

/** Запусти один раз у редакторі (Run), щоб дати скрипту дозвіл надсилати листи студентам. */
function authorizeMail() {
  return MailApp.getRemainingDailyQuota();
}
