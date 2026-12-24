# Ромчик: Весела Ферма (Romchyk: Happy Farm)

Спокійна браузерна гра-ферма для 4-річного Ромчика. Без встановлення, без
збірки, без залежностей: `index.html` і кілька файлів поруч. Працює в
будь-якому сучасному браузері на iPhone, iPad чи Mac, а після першого
відкриття й без інтернету. Можна додати на головний екран.

**Грати тут: <https://colobocman.github.io/romchyk-farm/>**

## Як грати

- Тваринка на фермі зголодніла — над нею зʼявляється хмаринка з їжею,
  а голос каже: «Зайчик хоче морквинку!»
- Натисни на потрібну їжу — трактор поїде і забере її в причіп.
- Тепер натисни на тваринку — трактор привезе гостинець.
- Тваринка їсть, радіє, а голос рахує: «Один! Два! Три!…»
- Пʼять нагодованих тваринок — і на фермі свято: вони йдуть парадом за
  машиною, і їх рахують від одного до пʼяти. Натиснута тваринка підстрибує.
- Після параду відчиняються двері сараю, і виїжджає **нова техніка**: трактор,
  вантажівка, пожежна, поліція, автобус, чорний бус, червона гоночна,
  мотоцикл, самокат, а далі по колу. Вона возить їжу в наступному раунді й
  памʼятається на пристрої (`rf_vehicle`). Натисни на неї — посигналить.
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
- **Лічба до пʼяти** — кожне годування рахується вголос, на параді тваринок
  перераховують ще раз.

### Як росте складність

Рахується від початку гри, тож перші два раунди завжди прості.

| Раунд | Що нового |
|---|---|
| 1–2 | одна їжа для кожної тваринки, літери, звуки, їжа, кольори |
| 3 | одна тваринка просить дві штуки (натиснути двічі); «Знайди цифру 3!» |
| 4 | «Скільки тут яблучок?»: порахувати на картці й вибрати цифру |
| 5–6 | дві тваринки просять дві або три штуки; з 6-го чотири таблички замість трьох |
| 7+ | три тваринки просять дві або три штуки |

> **Голос.** Усі фрази — записи Gemini TTS (голос Leda) у `letters-voice.js`; речення гра складає з
> частин (`spoken` в `index.html`), збирає `tools/build_voice.py`. Системний голос прибрано назовсім.
> Імен у записах немає.

### Файли

- `index.html` — уся гра; `stats.js` — статистика (спільна копія, не правити тут).
- `vehicles.js` — малюнки техніки з «Намалюй дорогу!», збирає `tools/build_vehicles.py`.
- `sw.js` — гра без інтернету. **З кожним оновленням піднімати версію `rf-vN`**,
  інакше телефони лишаться на старій. Новий файл гри дописувати у `FILES`.
- `icon.svg`, `assets/` — іконка для головного екрана.

## Запуск локально

```sh
python3 -m http.server 8000
```

і відкрити <http://localhost:8000>. Деплой — статичний GitHub Pages.

---

# English

A calm top-down farm game for a 4-year-old. A hungry animal shows a thought
bubble with the food it wants; the child taps the food, a friendly vehicle
(a tractor with a trailer) fetches it, then taps the animal to deliver. Five fed
animals walk in a parade and are counted, a new vehicle rolls out of the barn
as a gift and becomes the helper, then a new round starts. There is no way to lose:
wrong taps get a gentle spoken correction and the right target glows.

- Static files, vanilla JS, Canvas 2D, no build step: `index.html` is the game,
  `vehicles.js` the drawings, `letters-voice.js` the recordings. `sw.js` makes
  it work offline: bump `rf-vN` with every release.
- Ukrainian lines are spoken by recordings and shown in a bubble. The browser's
  speech synthesis is removed on purpose (it sounded awful) and must not
  return, not even as a fallback; recorded pieces are played by `Letters`.
- Procedural WebAudio music and SFX, unlocked by the PLAY tap (iOS-safe).
- Mobile-first: portrait and landscape layouts, touch + mouse + keyboard,
  DPR-aware canvas (capped at 2), generous tap targets.
- Educational mini-tasks between feedings: animal sounds («Хто сказав
  му-у?»), find-the-food, find-the-color, letters, digits, counting — none of them can fail;
  unanswered tasks reveal themselves kindly.

Serve with any static server (`python3 -m http.server 8000`) and open
`index.html`. See [docs/DESIGN.md](docs/DESIGN.md) for design notes.

## Статистика для батьків

Кнопка «📊 батькам» у меню (потримати секунду): час гри, рівні, букви й цифри, коли відкривали, спільно для чотирьох ігор.
Дані лишаються на пристрої. Код — `stats.js`, однаковий у чотирьох репозиторіях; оригінал у `romchyk-road/js/stats.js`.
