# Листи Design Quiz

`render.py` верстає три типи листів (табличний HTML з інлайн-стилями, 600 px, градієнт main color):

| Тип | Кому | Коли | Дані |
| --- | --- | --- | --- |
| `facts` | куратору | щопонеділка | `{"date", "facts":[{"text","topic","source","url"}]}` — 20 фактів |
| `questions` | куратору | щочетверга | `{"date", "questions":[{"text","options","correct","points","topic","source"}]}` — 20 питань |
| `student` | студенту, який сам лишив пошту | через кілька днів після квізу | `{"name","score","scoreWord","token","hard":{"text","answer","why"},"facts":[…],"cta","ctaUrl"}` |

```
python3 emails/render.py facts data.json > letter.html
```

Приклади — у `emails/examples/`.

Нові питання щочетверга лягають у `data/question-batches/<дата>.json` і додаються в `index.json`;
дашборд сам імпортує кожну партію в «Нові питання» один раз.
