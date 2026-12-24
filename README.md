# Ромчик: Весела Ферма (Romchyk: Happy Farm)

Спокійна браузерна гра-ферма для 4-річного Ромчика. Без встановлення, без
збірки, без залежностей — один `index.html`, який працює в будь-якому
сучасному браузері на iPhone, iPad чи Mac.

**Грати тут: <https://colobocman.github.io/romchyk-farm/>**

## Як грати

- Тваринка на фермі зголодніла — над нею зʼявляється хмаринка з їжею,
  а голос каже: «Зайчик хоче морквинку!»
- Натисни на потрібну їжу — візочок поїде і забере її в кошик.
- Тепер натисни на тваринку — візочок привезе гостинець.
- Тваринка їсть, радіє, а голос рахує: «Один! Два! Три!…»
- Пʼять нагодованих тваринок — і на фермі свято з конфеті та фанфарами!
- Можна просто тицяти по всьому: тваринки озиваються своїми голосами,
  сонечко сміється, качечка крякає. Програти неможливо.

### Тваринки та їхні смаколики

| Тваринка | Що любить |
|---|---|
| 🐰 зайчик | 🥕 морквинку, 🥬 капусту, 🍎 яблучко |
| 🐮 корівка | 🌾 сіно, 🍎 яблучко |
| 🐑 овечка | 🎃 гарбузик, 🥬 капусту, 🌾 сіно |
| 🐔 курочка | 🌽 кукурудзу |
| 🐷 поросятко | 🥔 картоплю, 🎃 гарбузик |
| 🐐 козеня | 🥬 капусту, 🍎 яблучко, 🥕 морквинку |

А ще на фермі живуть 🦆 качечка і 🐴 коник — їх можна гладити.

### Без програшу

- Жодного game over, здоровʼя, смерті чи покарань.
- Неправильна їжа? Голос мʼяко підкаже: «Це капуста. А треба морквинку!» —
  і правильна їжа засвітиться.
- Дитина задумалась? Через кілька секунд гра сама підсвітить потрібне,
  потім намалює пунктирну доріжку від візочка до цілі.

### Розвиваючі елементи

- **Назви тварин і їжі** — кожен запит озвучується: «Це зайчик. Зайчик хоче
  морквинку!»
- **Звуки тварин** — міні-завдання «Хто сказав му-у?»
- **Кольори** — міні-завдання «Знайди помаранчеву морквинку!»
- **Літери** — двічі за раунд на грядках стають три таблички: «Знайди букву О!».
  Спершу 16 найуживаніших букв від простих форм, кожна нова чергується зі знайомою.
- **Лічба до пʼяти** — кожне годування рахується вголос, на святі тваринок
  перераховують ще раз.

> **Голос.** Роботизований системний голос прибрано назовсім. Доки немає
> записаної озвучки, фрази видно в хмаринці, а озвучені лише звуки тварин і
> букви (`letters-voice.js`, записи з «Гонщика», збирає `tools/build_voice.py`).

## Запуск локально

```sh
python3 -m http.server 8000
```

і відкрити <http://localhost:8000>. Деплой — статичний GitHub Pages.

---

# English

A calm top-down farm game for a 4-year-old. A hungry animal shows a thought
bubble with the food it wants; the child taps the food, a friendly cart
fetches it, then taps the animal to deliver. Five fed animals trigger a
confetti celebration, then a new round starts. There is no way to lose:
wrong taps get a gentle spoken correction and the right target glows.

- Single static `index.html`: vanilla JS, Canvas 2D, no build step, no
  external assets; letter recordings live in `letters-voice.js`.
- Ukrainian lines are shown in an on-screen text bubble. The browser's
  speech synthesis is removed on purpose (it sounded awful) and must not
  return, not even as a fallback; recorded clips will plug into `Voice.say`.
- Procedural WebAudio music and SFX, unlocked by the PLAY tap (iOS-safe).
- Mobile-first: portrait and landscape layouts, touch + mouse + keyboard,
  DPR-aware canvas (capped at 2), generous tap targets.
- Educational mini-tasks between feedings: animal sounds («Хто сказав
  му-у?»), find-the-food, and find-the-color — none of them can fail;
  unanswered tasks reveal themselves kindly.

Serve with any static server (`python3 -m http.server 8000`) and open
`index.html`. See [docs/DESIGN.md](docs/DESIGN.md) for design notes.

## Статистика для батьків

Кнопка «📊 батькам» у меню (потримати секунду): час гри, рівні, букви й цифри, коли відкривали, спільно для чотирьох ігор.
Дані лишаються на пристрої. Код — `stats.js`, однаковий у чотирьох репозиторіях; оригінал у `romchyk-road/js/stats.js`.
