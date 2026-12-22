// Меню сторінок студента: «Квіз» показує замок, поки квіз закритий у дашборді;
// «Про мене» поки закрита (у «Студент вʼю» дашборда — відкрита). Підключати після api.js.
(function () {
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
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
    document.querySelectorAll('.site-nav a[data-about]').forEach((a) => {
      if (window.DQ_PREVIEW) { a.href = 'about-me'; setLock(a, false); return; }
      setLock(a, true);
      a.addEventListener('click', (e) => { e.preventDefault(); window.dqTrack && dqTrack('about_click'); window.dqSoonAbout(); });
    });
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
