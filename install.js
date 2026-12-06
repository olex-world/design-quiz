// Кнопка «встановити застосунок», як у YouTube: зʼявляється, лише коли браузер дозволяє встановлення.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  var deferred = null;
  var buttons = function () { return document.querySelectorAll('[data-install]'); };
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (!standalone) buttons().forEach(function (b) { b.hidden = false; });
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    buttons().forEach(function (b) { b.hidden = true; });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-install]');
    if (!b || !deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; buttons().forEach(function (x) { x.hidden = true; }); });
  });
})();
