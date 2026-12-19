// Аналітика для сторінок студента: Google Tag Manager (DQ_GTM_ID = 'GTM-XXXX') або напряму GA4 (DQ_GA_ID = 'G-XXXX').
// Якщо вписано обидва — працює GTM (GA4 тоді налаштовується всередині контейнера).
// Тег завантажується тільки після згоди людини (банер унизу). У режимі перегляду з дашборда нічого не рахуємо.
(function () {
  const KEY = 'dq:consent';
  const GTM = String(window.DQ_GTM_ID || '').trim();
  const ID = String(window.DQ_GA_ID || '').trim();
  const useGtm = /^GTM-[A-Z0-9]+$/i.test(GTM);
  let ready = false;
  const queue = [];
  function send(name, params) {
    if (useGtm) window.dataLayer.push(Object.assign({ event: name }, params));
    else window.gtag('event', name, params);
  }
  window.dqTrack = function (name, params) {
    if (ready) send(name, params || {});
    else if (queue.length < 20) queue.push([name, params || {}]);
  };
  if ((!useGtm && !/^G-[A-Z0-9]+$/i.test(ID)) || window.DQ_PREVIEW) return;

  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  function load() {
    if (ready) return;
    window.dataLayer = window.dataLayer || [];
    if (useGtm) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const g = document.createElement('script');
      g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM);
      document.head.appendChild(g);
      ready = true;
      queue.splice(0).forEach(([n, p]) => send(n, p));
      return;
    }
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ID, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
    ready = true;
    queue.splice(0).forEach(([n, p]) => send(n, p));
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  if (choice === 'granted') { load(); return; }
  if (choice === 'denied') return;

  function banner() {
    const el = document.createElement('div');
    el.className = 'consent'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Згода на аналітику');
    el.innerHTML =
      '<p class="consent-text">Рахую відвідування через Google Analytics, щоб робити квіз кращим. Дозволиш?</p>' +
      '<div class="consent-btns"><button type="button" class="c-btn c-ghost" data-c="denied">Ні, дякую</button>' +
      '<button type="button" class="c-btn" data-c="granted">Дозволити</button></div>';
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      save(b.dataset.c); if (b.dataset.c === 'granted') load();
      el.remove();
    });
    document.body.appendChild(el);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else banner();
})();
