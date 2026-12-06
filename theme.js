// Темна тема ввечері та вночі, навіть якщо на пристрої не ввімкнено автоматичне перемикання.
// Якщо пристрій сам у темній темі — сторінка темна завжди (це робить CSS).
(function () {
  var NIGHT_FROM = 20, NIGHT_TO = 7; // з 20:00 до 07:00 за місцевим часом
  function apply() {
    var h = new Date().getHours();
    document.documentElement.classList.toggle('night', h >= NIGHT_FROM || h < NIGHT_TO);
  }
  apply();
  setInterval(apply, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
})();
