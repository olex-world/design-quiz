// Тема за світловим днем: світла від сходу до заходу сонця, темна — решту доби.
// Місце визначаємо приблизно за часовим поясом браузера (без запиту геолокації).
// Якщо пристрій сам у темній темі — сторінка темна завжди (це робить CSS).
(function () {
  // Приблизні координати [широта, довгота] для поширених часових поясів.
  var ZONES = {
    'Europe/Kyiv': [50.45, 30.52], 'Europe/Kiev': [50.45, 30.52], 'Europe/Uzhgorod': [48.62, 22.29],
    'Europe/Zaporozhye': [47.84, 35.14], 'Europe/Simferopol': [44.95, 34.1], 'Europe/Chisinau': [47.01, 28.86],
    'Europe/Warsaw': [52.23, 21.01], 'Europe/Berlin': [52.52, 13.4], 'Europe/Prague': [50.08, 14.44],
    'Europe/Vienna': [48.21, 16.37], 'Europe/Budapest': [47.5, 19.04], 'Europe/Bratislava': [48.15, 17.11],
    'Europe/Bucharest': [44.43, 26.1], 'Europe/Sofia': [42.7, 23.32], 'Europe/Athens': [37.98, 23.73],
    'Europe/Istanbul': [41.01, 28.98], 'Europe/Vilnius': [54.69, 25.28], 'Europe/Riga': [56.95, 24.11],
    'Europe/Tallinn': [59.44, 24.75], 'Europe/Helsinki': [60.17, 24.94], 'Europe/Stockholm': [59.33, 18.07],
    'Europe/Oslo': [59.91, 10.75], 'Europe/Copenhagen': [55.68, 12.57], 'Europe/Amsterdam': [52.37, 4.9],
    'Europe/Brussels': [50.85, 4.35], 'Europe/Paris': [48.86, 2.35], 'Europe/Zurich': [47.38, 8.54],
    'Europe/Rome': [41.9, 12.5], 'Europe/Madrid': [40.42, -3.7], 'Europe/Lisbon': [38.72, -9.14],
    'Europe/London': [51.51, -0.13], 'Europe/Dublin': [53.35, -6.26], 'Europe/Minsk': [53.9, 27.57],
    'Asia/Tbilisi': [41.72, 44.79], 'Asia/Dubai': [25.2, 55.27], 'Asia/Tokyo': [35.68, 139.69],
    'America/New_York': [40.71, -74.0], 'America/Chicago': [41.88, -87.63], 'America/Denver': [39.74, -104.99],
    'America/Los_Angeles': [34.05, -118.24], 'America/Toronto': [43.65, -79.38], 'America/Vancouver': [49.28, -123.12],
    'Australia/Sydney': [-33.87, 151.21]
  };

  function place() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (ZONES[tz]) return ZONES[tz];
    // Невідомий пояс: довгота з UTC-зсуву (15° на годину), широта — помірна для півкулі за назвою поясу.
    var lon = -new Date().getTimezoneOffset() / 4;
    var south = /^(Australia|Antarctica|Pacific\/Auckland|America\/(Argentina|Sao_Paulo|Santiago|Montevideo)|Africa\/Johannesburg)/.test(tz);
    return [south ? -35 : 48, lon];
  }

  // Схід і захід сонця (алгоритм NOAA, точність — кілька хвилин для заданих координат).
  // Повертає моменти в мілісекундах або null для полярного дня/ночі.
  function sunTimes(date, lat, lon) {
    var rad = Math.PI / 180;
    var noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    var jd = noon.getTime() / 86400000 + 2440587.5;
    var n = Math.round(jd - 2451545.0 - 0.0009 + lon / 360);
    var jStar = 2451545.0 + 0.0009 + n - lon / 360;
    var M = (357.5291 + 0.98560028 * (jStar - 2451545.0)) % 360;
    var C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    var L = (M + C + 180 + 102.9372) % 360;
    var jTransit = jStar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    var dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    var cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (cosH > 1) return { polar: 'night' };
    if (cosH < -1) return { polar: 'day' };
    var H = Math.acos(cosH) / rad / 360;
    var toMs = function (j) { return (j - 2440587.5) * 86400000; };
    return { rise: toMs(jTransit - H), set: toMs(jTransit + H) };
  }

  var where = place();
  function apply() {
    var now = new Date();
    var s = sunTimes(now, where[0], where[1]);
    var night = s.polar ? s.polar === 'night' : (now.getTime() < s.rise || now.getTime() > s.set);
    document.documentElement.classList.toggle('night', night);
  }
  apply();
  setInterval(apply, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
})();
