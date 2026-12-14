// Тема: за замовчуванням повторює систему (prefers-color-scheme у tokens.css).
// Якщо студент натиснув перемикач, вибір зберігається, і ми ставимо клас .night (темна) або .day (світла).
(function () {
  var KEY = 'dq:theme';
  var root = document.documentElement;
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(mode) {
    root.classList.toggle('night', mode === 'dark');
    root.classList.toggle('day', mode === 'light');
  }
  apply(saved());
  window.dqTheme = {
    // поточна тема з урахуванням системи
    current: function () {
      var m = saved();
      if (m === 'dark' || m === 'light') return m;
      return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    set: function (mode) { try { localStorage.setItem(KEY, mode); } catch (e) {} apply(mode); }
  };
})();
