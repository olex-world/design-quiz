#!/usr/bin/env python3
"""Збирає i18n-en.js: інтерфейс (i18n/ui.js) + 36 питань квізу + факти.
Запуск з кореня репозиторію: python3 i18n/build.py"""
import json, re, subprocess, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
norm = lambda s: re.sub(r'\s+', ' ', str(s)).strip()
subprocess.run(['node', R/'i18n/dump-quiz.js', R/'apps-script/Code.gs', '/tmp/dq-quiz-uk.json'], check=True)
uk = json.load(open('/tmp/dq-quiz-uk.json')); en = json.load(open(R/'i18n/quiz-en.json'))
assert len(uk) == len(en), (len(uk), len(en))
content = {}
def put(k, v, where):
    k, v = norm(k), norm(v)
    if not re.search('[А-Яа-яІіЇїЄєҐґ]', k): return
    if k in content and content[k] != v: print('конфлікт', where, k, '→', content[k], '|', v, file=sys.stderr)
    content[k] = v
for i, (a, b) in enumerate(zip(uk, en)):
    assert len(a['o']) == len(b['o']), i
    put(a['q'], b['q'], f'q{i+1}')
    for x, y in zip(a['o'], b['o']): put(x, y, f'q{i+1}')
facts = json.load(open(R/'data/facts.json'))
fen = {}
for line in open(R/'i18n/facts-en.txt', encoding='utf-8'):
    if line.strip(): n, t = line.strip().split(' ', 1); fen['fact-' + n] = t
missing = [f['id'] for f in facts if f['id'] not in fen]
if missing: print('без перекладу:', missing, file=sys.stderr)
for f in facts:
    if f['id'] in fen: put(f['text'], fen[f['id']], f['id'])
ui = (R/'i18n/ui.js').read_text(encoding='utf-8')
out = ('// Згенеровано i18n/build.py — не редагуй вручну.\n'
  'window.DQ_EN = (function () {\n'
  'const pl = (n, one, many) => (Number(n) === 1 ? one : many);\n'
  'const noun = (n, w) => { for (const [re, one, many] of UI_NOUNS) if (re.test(w)) return pl(n, one, many); return null; };\n'
  'let tr = () => null;\n' + ui +
  '\nconst CONTENT = ' + json.dumps(content, ensure_ascii=False, indent=0) + ';\n'
  'const exact = {}; Object.keys(UI_EXACT).forEach((k) => { exact[k.replace(/\\s+/g, " ").trim()] = UI_EXACT[k]; });\n'
  'Object.assign(exact, CONTENT);\n'
  'return { exact, patterns: UI_PATTERNS, setTr(f) { tr = f; } };\n})();\n')
(R/'i18n-en.js').write_text(out, encoding='utf-8')
print('ok', len(content), 'content strings')
