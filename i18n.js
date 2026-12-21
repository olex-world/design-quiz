// Мова інтерфейсу: українська (як є в розмітці) або англійська (переклад з i18n-en.js).
// Вибір зберігається в localStorage «dq:lang». Тексти перекладаються на льоту: і розмітка, і все, що скрипти додають пізніше.
(function () {
  const KEY = 'dq:lang';
  const CYR = /[А-Яа-яІіЇїЄєҐґ]/;
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'content'];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  // Словник (i18n-en.js, ~100 КБ) вантажимо лише тим, хто читає англійською: до сторінки — якщо мову вже обрано, інакше — при перемиканні.
  let D = null;
  function useDict() { if (D || !window.DQ_EN) return !!D; D = window.DQ_EN; if (D.setTr) D.setTr(tr); return true; }
  let dictP = null;
  function loadDict() {
    if (useDict()) return Promise.resolve();
    if (!dictP) dictP = new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = 'i18n-en.js';
      sc.onload = () => { useDict(); res(); }; sc.onerror = () => { dictP = null; rej(new Error('i18n')); };
      document.head.appendChild(sc);
    });
    return dictP;
  }
  let lang = 'uk';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'uk'; } catch (e) {}

  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const missing = new Set();
  function tr(s) {
    const k = norm(String(s || ''));
    if (!k || !CYR.test(k) || !D) return null;
    if (Object.prototype.hasOwnProperty.call(D.exact, k)) return D.exact[k];
    for (const [re, fn] of D.patterns) {
      const m = k.match(re);
      if (m) { const r = typeof fn === 'function' ? fn(...m) : k.replace(re, fn); if (r != null) return r; }
    }
    missing.add(k);
    return null;
  }
  useDict();

  // Оригінали, щоб повернути українську без перезавантаження.
  const origText = new WeakMap();   // текстовий вузол → { uk, en }
  const origAttr = new WeakMap();   // елемент → { attr: { uk, en } }
  const skipNode = (n) => { for (let e = n.parentNode; e && e.nodeType === 1; e = e.parentNode) { if (SKIP[e.nodeName] || e.hasAttribute('data-noi18n')) return true; } return false; };

  function doText(n) {
    const rec = origText.get(n);
    if (rec && n.data === rec.en) return;                    // уже наш переклад
    if (!CYR.test(n.data) || skipNode(n)) return;
    const t = tr(n.data); if (t == null) return;
    const lead = n.data.match(/^\s*/)[0], tail = n.data.match(/\s*$/)[0];
    const en = lead + t + tail;
    origText.set(n, { uk: n.data, en });
    n.data = en;
  }
  function doAttrs(el) {
    if (el.hasAttribute && el.hasAttribute('data-noi18n')) return;
    for (const a of ATTRS) {
      if (a === 'content' && el.nodeName !== 'META') continue;
      const v = el.getAttribute && el.getAttribute(a); if (!v || !CYR.test(v)) continue;
      const t = tr(v); if (t == null) continue;
      let rec = origAttr.get(el); if (!rec) { rec = {}; origAttr.set(el, rec); }
      rec[a] = { uk: v, en: t };
      el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) { if (SKIP[root.nodeName] || root.hasAttribute('data-noi18n')) return; doAttrs(root); }
    const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === 1 && (SKIP[n.nodeName] || n.hasAttribute('data-noi18n')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    for (let n = it.nextNode(); n; n = it.nextNode()) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function restore(root) {
    const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = it.currentNode; n; n = it.nextNode()) {
      if (n.nodeType === 3) { const r = origText.get(n); if (r && n.data === r.en) n.data = r.uk; origText.delete(n); }
      else { const r = origAttr.get(n); if (r) { for (const a in r) if (n.getAttribute(a) === r[a].en) n.setAttribute(a, r[a].uk); origAttr.delete(n); } }
    }
  }

  const mo = new MutationObserver((list) => {
    if (lang !== 'en') return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { const r = origAttr.get(m.target); const v = m.target.getAttribute(m.attributeName); if (!(r && r[m.attributeName] && r[m.attributeName].en === v)) doAttrs(m.target); }
      else m.addedNodes.forEach(walk);
    }
  });
  mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  function apply() {
    document.documentElement.lang = lang;
    if (lang === 'en') walk(document.documentElement); else restore(document.documentElement);
  }
  if (lang === 'en') { document.documentElement.lang = 'en'; if (useDict()) walk(document.documentElement); else loadDict().then(() => { if (lang === 'en') walk(document.documentElement); }).catch(() => {}); }

  // ── перемикач у футері: прапор поточної мови, SVG ──
  const FLAG_UA = '<svg class="flag" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="15" fill="#0057B7"/><rect y="15" width="30" height="15" fill="#FFD700"/></svg>';
  const FLAG_GB = '<svg class="flag" viewBox="15 0 30 30" aria-hidden="true"><defs><clipPath id="dqGbT"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath></defs><rect x="0" y="0" width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#dqGbT)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>';
  function syncToggle() {
    const b = document.getElementById('langToggle'); if (!b) return;
    if (!b.firstElementChild) b.innerHTML = '<span class="flag-ua">' + FLAG_UA + '</span><span class="flag-gb">' + FLAG_GB + '</span>';
    b.classList.toggle('is-en', lang === 'en');
    const label = lang === 'en' ? 'Мова: English. Перемкнути на українську' : 'Мова: українська. Switch to English';
    b.setAttribute('data-noi18n', ''); b.setAttribute('aria-label', label); b.title = lang === 'en' ? 'English' : 'Українська';
  }
  function mountToggle() {
    const b = document.getElementById('langToggle'); if (!b || b.dataset.ready) return;
    b.dataset.ready = '1'; syncToggle();
    b.addEventListener('click', () => set(lang === 'en' ? 'uk' : 'en'));
  }
  function set(l) {
    l = l === 'en' ? 'en' : 'uk'; if (l === lang) return;
    lang = l; try { localStorage.setItem(KEY, l); } catch (e) {}
    syncToggle();
    const done = () => { if (lang !== l) return; apply(); window.dispatchEvent(new CustomEvent('dq:lang', { detail: { lang } })); };
    if (l === 'en' && !useDict()) loadDict().then(done, () => { lang = 'uk'; syncToggle(); }); else done();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountToggle); else mountToggle();
  window.addEventListener('storage', (e) => { if (e.key === KEY) set(e.newValue); });

  window.dqI18n = {
    lang: () => lang,
    set,
    t: (s) => (lang === 'en' ? (tr(s) || s) : s),
    locale: () => (lang === 'en' ? 'en-GB' : 'uk-UA'),
    missing: () => [...missing]
  };
})();
