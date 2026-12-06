// Спільний клієнт до API. JSON іде як text/plain, щоб Apps Script приймав запит без CORS-preflight.
window.dqApi = async function (action, data) {
  const url = window.DQ_API;
  if (!url) throw new Error('Сайт ще не підключений до таблиці: впиши URL у config.js.');
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, data || {})),
      redirect: 'follow'
    });
  } catch (e) {
    throw new Error('Немає звʼязку із сервером. Перевір інтернет.');
  }
  let body;
  try { body = await res.json(); } catch (e) { throw new Error('Сервер відповів незрозуміло. Спробуй ще раз.'); }
  if (!body.ok) throw new Error(body.error || 'Помилка сервера.');
  return body.data;
};
