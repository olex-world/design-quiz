"""Верстка листів Design Quiz. Запуск: python3 emails/render.py <тип> <дані.json> > лист.html
Типи: facts (фан-факти куратору), questions (нові питання куратору), student (утримання студента).
Табличний HTML з інлайн-стилями: так листи однаково виглядають у Gmail, Apple Mail і Outlook."""
import html, json, sys

SITE = 'https://olex-world.github.io/design-quiz/'
ORANGE = '#DC5D3E'
GRAD = 'linear-gradient(45deg,#E79263,#D22718)'
FONT = "'Onest','Helvetica Neue',Helvetica,Arial,sans-serif"
MONO = "'JetBrains Mono',Menlo,Consolas,monospace"
INK, MUTED, LINE, BG, CARD = '#21201C', '#63635E', '#DAD9D6', '#F1F0EF', '#FFFFFF'
e = lambda s: html.escape(str(s or ''))

def button(label, url):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            f'<td bgcolor="{ORANGE}" style="border-radius:999px;background:{ORANGE};background-image:{GRAD};">'
            f'<a href="{e(url)}" style="display:inline-block;padding:15px 28px;font:600 16px/1 {FONT};color:#ffffff;text-decoration:none;border-radius:999px;">{e(label)} &rarr;</a>'
            f'</td></tr></table>')

def meta(*parts):
    return f'<div style="font:500 12px/1.4 {MONO};color:{MUTED};margin:0 0 8px;">' + ' &middot; '.join(e(p) for p in parts if p) + '</div>'

def card(inner):
    return (f'<tr><td style="padding:0 0 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
            f'style="background:{CARD};border:1px solid {LINE};border-radius:16px;"><tr><td style="padding:18px 20px;">{inner}</td></tr></table></td></tr>')

def layout(preheader, eyebrow, title, intro, body_rows, footer):
    return f'''<!doctype html>
<html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>{e(title)}</title></head>
<body style="margin:0;padding:0;background:{BG};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">{e(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{BG};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 4px 16px;font:800 16px/1 {FONT};color:{INK};">projector.</td></tr>
<tr><td bgcolor="{ORANGE}" style="background:{ORANGE};background-image:{GRAD};border-radius:20px;padding:28px 28px 26px;">
  <div style="font:500 12px/1 {MONO};color:#FFE4D6;text-transform:lowercase;margin:0 0 12px;">{e(eyebrow)}</div>
  <div style="font:800 32px/1.05 {FONT};color:#ffffff;letter-spacing:-0.5px;">{title}</div>
</td></tr>
<tr><td style="padding:22px 4px 18px;font:400 16px/1.55 {FONT};color:{INK};">{intro}</td></tr>
{body_rows}
<tr><td style="padding:20px 4px 0;font:400 12px/1.6 {FONT};color:{MUTED};">{footer}</td></tr>
</table></td></tr></table></body></html>'''

def srcs(x):
    """Джерела: links = [[назва, url], ...] (2–3 сторінки з довірених джерел); старий формат — одне поле url."""
    items = x.get('links') or ([['Джерело', x['url']]] if x.get('url') else [])
    if not items: return ''
    li = ''.join(f'<div style="padding:2px 0;"><a href="{e(u)}" style="font:400 13px/1.45 {FONT};color:{INK};text-decoration:underline;">{e(t)}</a></div>' for t, u in items)
    return f'<div style="margin-top:12px;padding-top:10px;border-top:1px solid {LINE};"><div style="font:600 11px/1.4 {FONT};color:{MUTED};text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px;">Джерела</div>{li}</div>'

def facts(d):
    rows = ''
    for i, f in enumerate(d['facts'], 1):
        link = srcs(f)
        rows += card(meta(f'{i:02d}', f.get('topic'), f.get('source')) +
                     f'<div style="font:500 16px/1.5 {FONT};color:{INK};">{e(f["text"])}</div>' + link)
    rows += f'<tr><td style="padding:12px 4px 0;">{button("Переглянути в дашборді", SITE + "admin.html")}</td></tr>'
    n = len(d['facts'])
    return layout(f'{n} нових фан-фактів чекають на тебе в драфтах', f'фан фактс · {d["date"]}',
                  f'Нова порція: {n} фан-фактів',
                  f'Привіт! Зібрав для тебе {n} свіжих фактів з наших довірених джерел. Усі вони вже лежать у дашборді як <b>драфт</b>: опублікуй ті, що сподобаються.',
                  rows, 'Ти отримуєш цей лист, бо розсилку ввімкнено у вкладці «Факти» дашборду. Вимкнути її можна там само одним перемикачем.')

def questions(d):
    rows = ''
    for i, q in enumerate(d['questions'], 1):
        opts = ''
        for j, o in enumerate(q['options']):
            ok = j == q['correct']
            opts += (f'<tr><td style="padding:3px 0;font:{"600" if ok else "400"} 14px/1.45 {FONT};color:{INK if ok else MUTED};">'
                     f'<span style="display:inline-block;width:18px;color:{ORANGE if ok else MUTED};">{"&#10003;" if ok else "&middot;"}</span>{e(o)}</td></tr>')
        pts = q.get('points', 1)
        rows += card(meta(f'{i:02d}', {'switcher':'Switcher','junior':'Junior','middle':'Middle','senior':'Senior'}.get(q.get('level',''), ''), q.get('topic'), q.get('source'), f'{pts} {"бал" if pts == 1 else "бали"}') +
                     f'<div style="font:600 16px/1.4 {FONT};color:{INK};margin:0 0 8px;">{e(q["text"])}</div>'
                     f'<table role="presentation" cellpadding="0" cellspacing="0" border="0">{opts}</table>' + srcs(q))
    rows += f'<tr><td style="padding:12px 4px 0;">{button("Розібрати нові питання", SITE + "admin.html")}</td></tr>'
    n = len(d['questions'])
    return layout(f'{n} нових питань для квізу', f'нові питання · {d["date"]}', f'{n} нових питань для квізу',
                  f'Привіт! Ось {n} нових питань із наших джерел. Вони вже у вкладці <b>«Нові питання»</b> дашборду: додай у квіз ті, що подобаються, відредагуй або видали решту. Правильна відповідь позначена &#10003;.',
                  rows, 'Ти отримуєш цей лист щочетверга, бо ти куратор цього квізу.')

def student(d):
    rows = ''
    if d.get('score') is not None:
        rows += card(meta('твій результат') + f'<div style="font:800 44px/1 {FONT};color:{ORANGE};">{e(d["score"])}<span style="font:500 18px/1 {FONT};color:{INK};"> {e(d.get("scoreWord","балів"))}</span></div>')
    if d.get('hard'):
        h = d['hard']
        rows += card(meta('питання, на якому спіткнулась більшість') +
                     f'<div style="font:600 16px/1.4 {FONT};color:{INK};margin:0 0 6px;">{e(h["text"])}</div>'
                     f'<div style="font:400 15px/1.5 {FONT};color:{INK};">Правильна відповідь: <b>{e(h["answer"])}</b>. {e(h.get("why",""))}</div>')
    for f in d.get('facts', []):
        rows += card(meta('фан факт', f.get('topic'), f.get('source') if f.get('source') != f.get('topic') else '') + f'<div style="font:500 16px/1.5 {FONT};color:{INK};">{e(f["text"])}</div>')
    rows += f'<tr><td style="padding:12px 4px 0;">{button(d.get("cta","Пройти квіз ще раз"), d.get("ctaUrl", SITE))}</td></tr>'
    name = e(d.get('name') or '')
    unsub = SITE + 'index.html?unsubscribe=' + e(d.get('token', ''))
    return layout(f'{d.get("name") or "Привіт"}, ось що ми приготували після квізу', 'design quiz',
                  (f'{name}, привіт!' if name else 'Привіт!'),
                  'Дякую, що почілили разом на квізі 😈 Тримай коротку добірку: твій результат, питання, яке підступно заплутало майже всіх, і кілька фан-фактів, щоб було що розповісти на наступній парі.',
                  rows, f'Лист прийшов, бо після квізу цю адресу вказали для розбору. <a href="{unsub}" style="color:{MUTED};">Відписатися</a> — один клік, без питань.')

if __name__ == '__main__':
    kind, path = sys.argv[1], sys.argv[2]
    data = json.load(open(path, encoding='utf-8'))
    sys.stdout.write({'facts': facts, 'questions': questions, 'student': student}[kind](data))
