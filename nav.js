// Меню сторінок студента: «Квіз» показує замок, поки квіз закритий у дашборді;
// Підключати після api.js.
(function () {
  const LOCK = '<svg class="mi lock" viewBox="0 -960 960 960" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M220-80q-24.75 0-42.37-17.63Q160-115.25 160-140v-434q0-24.75 17.63-42.38Q195.25-634 220-634h70v-96q0-78.85 55.61-134.42Q401.21-920 480.11-920q78.89 0 134.39 55.58Q670-808.85 670-730v96h70q24.75 0 42.38 17.62Q800-598.75 800-574v434q0 24.75-17.62 42.37Q764.75-80 740-80H220Zm0-60h520v-434H220v434Zm314.5-162.03Q557-324.06 557-355q0-30-22.67-54.5t-54.5-24.5q-31.83 0-54.33 24.5t-22.5 55q0 30.5 22.67 52.5t54.5 22q31.83 0 54.33-22.03ZM350-634h260v-96q0-54.17-37.88-92.08-37.88-37.92-92-37.92T388-822.08q-38 37.91-38 92.08v96ZM220-140v-434 434Z"/></svg>';
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const setLock = (a, on) => {
    if (!a) return;
    a.classList.toggle('is-locked', !!on);
    const l = a.querySelector('.lock');
    if (on && !l) a.insertAdjacentHTML('beforeend', LOCK);
    if (!on && l) l.remove();
  };
  const quizLinks = () => document.querySelectorAll('.site-nav a[data-quiz]');
  const group = () => get('dq:lastGroup') || 'general';

  /* сторінка квізу сама каже, відкритий він чи ні */
  window.dqNavQuiz = function (open) { quizLinks().forEach((a) => setLock(a, !window.DQ_PREVIEW && open === false)); };

  /* «скоро буде» для «Про мене» */
  const SOON = ['Про мене — зовсім скоро', 'Готую сторінку про себе: хто я, чим займаюсь і де мене знайти. Поки що — зазирни у Фан Фактс 🙂'];
  let back = null;
  function modal() {
    let m = document.getElementById('navSoon');
    if (m) return m;
    m = document.createElement('div');
    m.className = 'modal'; m.id = 'navSoon'; m.hidden = true;
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'navSoonT'); m.setAttribute('aria-describedby', 'navSoonS');
    m.innerHTML = '<div class="modal-card"><h2 id="navSoonT"></h2><p class="sub" id="navSoonS"></p><div class="btns"><button class="btn" type="button" id="navSoonOk">Чекатиму</button></div></div>';
    document.body.appendChild(m);
    const close = () => { m.hidden = true; if (back && back.focus) back.focus(); };
    m.querySelector('#navSoonOk').addEventListener('click', close);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) close(); });
    return m;
  }
  window.dqSoonAbout = function () {
    const m = modal();
    m.querySelector('#navSoonT').textContent = SOON[0];
    m.querySelector('#navSoonS').textContent = SOON[1];
    back = document.activeElement; m.hidden = false; m.querySelector('#navSoonOk').focus();
  };

  function init() {
    if (window.DQ_PREVIEW || document.body.dataset.page === 'quiz') return;
    /* інші сторінки: спершу те, що вже знає цей пристрій, потім тиха перевірка на сервері */
    const g = group(), cached = get('dq:quizCache:' + g);
    if (cached && typeof cached.open === 'boolean') window.dqNavQuiz(cached.open);
    let device = get('dq:device');
    if (!device) {
      device = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
      try { localStorage.setItem('dq:device', JSON.stringify(device)); } catch (e) {}
    }
    window.dqApi && dqApi('quiz', { group: g, device }).then((r) => {
      if (!r) return;
      try { localStorage.setItem('dq:quizCache:' + g, JSON.stringify(r)); } catch (e) {}
      window.dqNavQuiz(!!r.open);
    }).catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
