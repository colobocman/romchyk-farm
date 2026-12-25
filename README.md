# Ромчик: Весела Ферма (Romchyk: Happy Farm)

Браузерна гра-ферма для Ромчика, 5 років. Без встановлення, без
збірки, без залежностей: `index.html` і кілька файлів поруч. Працює в
будь-якому сучасному браузері на iPhone, iPad чи Mac, а після першого
відкриття й без інтернету. Можна додати на головний екран.

**Грати тут: <https://colobocman.github.io/romchyk-farm/>**

Попередня версія (для 4 років) лишилась поруч: [`v1/`](https://colobocman.github.io/romchyk-farm/v1/),
зі своїм прогресом (`rf_vehicle`, `rf_letters`) і кешем (`rf1-`).

## Як грати

- Над тваринкою хмаринка із замовленням. Кожне натискання на грядку кладе в машину одну штуку,
  під машиною видно, скільки вже є.
- Коли здається, що досить, натисни на тваринку. **Гра не підказує, коли зупинитись**: забагато,
  то зайве покотиться назад («Досить!»), замало, то тваринка попросить «Ще!».
- Правильно з першого разу: серце в рядку золоте.
- П'ять замовлень, між ними три головоломки, в кінці місія, парад і нова техніка з сараю.
- Після кожного рівня в однієї з тваринок зʼявляється малюк, а на фермі настає інша пора року.

### Замовлення

| Вид | Приклад |
|---|---|
| кілька страв | 3 🥕 2 🍎, згодом три страви |
| додавання | 3 + 4 🥔, згодом 2 + 1 + 3 |
| віднімання | 9 − 5 🍎, згодом 18 − 12 |
| памʼять | за кілька секунд хмаринка закривається; натисни на тваринку, щоб глянути ще раз |

### Головоломки й місії

- **Приклад**, **загублене число в ряду** (кроки 1, 2, 5, −1, 3… до 50), **загублена буква в слові**: відповідь на табличках.
- **Візерунок**: що далі, 🥬🥬🥕🥬🥬❓.
- **Луна**: тваринки озиваються по черзі, повтори (3–6 голосів).
- **Порівну**: роздай 12 гарбузиків трьом тваринкам однаково.
- **Слово**: збери з табличок слово до картинки.
- **Шикування**: постав тваринок за числами від меншого до більшого або навпаки; так вони й підуть на парад.

Місія в кінці рівня по колу: шикування, слово, порівну, луна. На параді рахують не від одного,
а двійками, від шести, назад чи непарними.

### Складність

Шість сходинок (`diff` 0–5). До трьох помилок за рівень: на сходинку вище, понад девʼять: на нижчу.
Рівень, сходинка й машина зберігаються в `rf2_progress`.

### Без програшу

Немає часу й програшу. За 14 секунд роздумів потрібне починає світитись, за 26 під прикладом
зʼявляються штуки, які можна порахувати, і пунктирна доріжка.

> **Голос.** Усі фрази — записи Gemini TTS (голос Leda) у `letters-voice.js`; речення гра складає з
> частин (`spoken` в `index.html`), збирає `tools/build_voice.py`.
> Числа записано лише до десяти, більші гра показує мовчки. Системний голос прибрано назовсім.
> Імен у записах немає.

### Файли

- `plan.js` — що буде на рівні: замовлення, головоломки, місії (без малювання). Перевірка: `node tests/plan.test.js`.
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

A top-down farm game for a 5-year-old. An animal asks for an order (several foods, a sum,
or an order to remember); every tap on a bed loads one piece, and the child decides when it is
enough. Between five orders stand three puzzles, then a mission, a parade and a new vehicle.
There is no way to lose. The version for a 4-year-old is kept in `v1/`.

- Static files, vanilla JS, Canvas 2D, no build step: `index.html` is the game,
  `vehicles.js` the drawings, `letters-voice.js` the recordings. `sw.js` makes
  it work offline: bump `rf-vN` with every release.
- Ukrainian lines are spoken by recordings and shown in a bubble. The browser's
  speech synthesis is removed on purpose (it sounded awful) and must not
  return, not even as a fallback; recorded pieces are played by `Letters`.
- Procedural WebAudio music and SFX, unlocked by the PLAY tap (iOS-safe).
- Mobile-first: portrait and landscape layouts, touch + mouse + keyboard,
  DPR-aware canvas (capped at 2), generous tap targets.
- Rounds are made by `plan.js` (pure logic, tested by `tests/plan.test.js`); difficulty follows the child.

Serve with any static server (`python3 -m http.server 8000`) and open
`index.html`. See [docs/DESIGN.md](docs/DESIGN.md) for design notes.

## Статистика для батьків

Кнопка «📊 батькам» у меню (потримати секунду): час гри, рівні, букви й цифри, коли відкривали, спільно для чотирьох ігор.
Дані лишаються на пристрої. Код — `stats.js`, однаковий у чотирьох репозиторіях; оригінал у `romchyk-road/js/stats.js`.
