/* Round maker for «Весела Ферма»: whom to feed, with what, and which puzzles
 * stand between the errands. Pure logic, no drawing, checked by
 * tests/plan.test.js. `diff` is 0 (the easiest) to 5. */
(function (root) {
  'use strict';
  const Plan = {};
  Plan.TOP = 5;

  /* who eats what; the names match FOODS and ANIMALS in index.html */
  Plan.DIET = {
    rabbit: ['carrot', 'cabbage', 'apple'],
    cow: ['hay', 'apple', 'corn'],
    sheep: ['pumpkin', 'cabbage', 'hay'],
    chicken: ['corn', 'cabbage', 'pumpkin'],
    pig: ['potato', 'pumpkin', 'apple'],
    goat: ['cabbage', 'apple', 'carrot'],
  };
  Plan.FOODS = ['carrot', 'pumpkin', 'cabbage', 'corn', 'hay', 'potato', 'apple'];

  /* A recording 'А!|Б!' is the first of the two that exists (some are still to be recorded).
   * word, picture, recording (when it is not «Слово!»; '' means there is none).
   * The first ones are the closest to a child; the list opens up as `diff` grows. */
  Plan.WORDS = [
    ['МАМА', '👩'], ['ТАТО', '👨'], ['БАБА', '👵'], ['РОМЧИК', '👦', ''],
    ['КІТ', '🐱'], ['ПЕС', '🐶'], ['ДІМ', '🏠'], ['СИР', '🧀'], ['ЛЕВ', '🦁'],
    ['НІС', '👃'], ['СОВА', '🦉'], ['СЛОН', '🐘'], ['ЛИС', '🦊'], ['РИБА', '🐟'], ['ЖУК', '🐞'],
    ['ВОДА', '💧'], ['ВОВК', '🐺'], ['СІНО', '🌾', 'сіно!'], ['ЗИМА', '⛄'],
    ['КОЗА', '🐐'], ['СІК', '🧃'], ['МЕД', '🍯'],
    ['МОРЕ', '🌊', 'Море'], ['КИТ', '🐳'], ['ДЖИП', '🚙', 'Джип'], ['ГРИБ', '🍄'], ['СНІГ', '❄️'],
  ];
  /* New words come with skill, and also just with time: whoever finds the sums hard must not be left with four words. */
  let round = 0;
  Plan.words = (diff, level = round) => Plan.WORDS.slice(0, Math.max([4, 9, 15, 22, 27, 27][diff], level < 5 ? 4 : level < 12 ? 9 : level < 20 ? 15 : level < 30 ? 22 : 27));
  Plan.wordKey = (w) => (w[2] === undefined ? w[0][0] + w[0].slice(1).toLowerCase() + '!' : w[2]);
  const WHO = Plan.WHO = Object.fromEntries(Plan.WORDS.map((w) => [w[0], w[1]]));

  const int = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
  const one = (list, rng) => list[Math.floor(rng() * list.length)];
  const shuffled = Plan.shuffled = function (list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  /* a word that was not there just now */
  let recent = [];
  function freshWord(list, rng) {
    const left = list.filter((w) => !recent.includes(w[0])), w = one(left.length ? left : list, rng);
    recent = [w[0], ...recent].slice(0, list.length > 6 ? 5 : 2);
    return w;
  }
  /* a sum that was not there just now: `make` is asked again while its text is a recent one */
  let sums = [];
  function freshSum(make) {
    const key = (x) => x.text.split(' = ')[0];
    let x = make();
    for (let i = 0; i < 30 && sums.includes(key(x)); i++) x = make();
    sums = [key(x), ...sums].slice(0, 5);
    return x;
  }
  /* numbers that look right but are not: neighbours and a step off; past ten only when the answer is there */
  function near(v, step, count, rng) {
    const s = Math.abs(step);
    const list = [v + 1, v - 1, v + 2, v - 2, v + 3, v - 3, ...(s > 2 ? [v + s - 1, v - s + 1] : [])];
    return [...new Set(shuffled(list, rng))].filter((x) => x >= 1 && x <= (v > 10 ? 25 : 10) && x !== v)
      .sort((a, b) => (Math.abs(a - v) > 2) - (Math.abs(b - v) > 2)).slice(0, count).map(String);
  }
  /* n in `count` parts, none of them empty */
  function parts(n, count, rng) {
    const list = [];
    for (let left = count - 1; left >= 0; left--) { const p = left ? int(1, Math.min(6, n - left), rng) : n; list.push(p); n -= p; }
    return list;
  }
  const spoken = (nums) => ['Скільки буде', ...nums.map((n, i) => (i < nums.length - 1 ? n + ' плюс' : n + '?'))];
  const POPULAR = 'ОАМТНРСІКЛПЕВИДУЯЗБГЧ'.split('');
  /* І and И are never offered against each other: КІТ and КИТ are both words */
  const TWIN = { І: 'И', И: 'І' };
  const strange = (word) => POPULAR.filter((c) => !word.includes(c) && !(TWIN[c] && word.includes(TWIN[c])));
  const others = (word, count, rng) => shuffled(strange(word), rng).slice(0, count);

  /* ---- Orders. The child loads the pieces and decides when it is enough. ----
   * pair   3 🥕 + 2 🍎: several foods at once
   * sum    🥕 3 + 4: work out how many
   * minus  🥕 9 − 5
   * three  🥕 2 + 1 + 3
   * memory the bubble closes after a few seconds, a tap on the animal opens it again */
  const ORDERS = [
    ['pair', 'sum', 'pair'],
    ['pair', 'sum', 'memory'],
    ['sum', 'minus', 'memory'],
    ['pair', 'three', 'minus'],
    ['three', 'memory', 'minus'],
    ['trio', 'three', 'minus'],
  ];
  /* one kind of food, the number is a sum to work out */
  function worked(kind, food, diff, rng) {
    let n, text;
    if (kind === 'minus') {
      n = int(2, 6, rng);
      const b = int(1, Math.min(4 + (diff > 3), 10 - n), rng);
      text = (n + b) + ' − ' + b;
    } else {
      n = kind === 'three' ? int(4, 6 + (diff > 3 ? 2 : 0), rng) : int(3, 5 + Math.min(diff, 3), rng);
      text = parts(n, kind === 'three' ? 3 : 2, rng).join(' + ');
    }
    return { items: [{ food, n }], text };
  }
  /* several kinds, never more than ten pieces */
  function several(foods, diff, rng) {
    const top = foods.length > 2 ? 3 : diff < 2 ? 3 : 4;
    return foods.map((food) => ({ food, n: int(1, top, rng) }));
  }
  Plan.order = function (kind, animal, diff, rng) {
    const foods = shuffled(Plan.DIET[animal], rng), o = { type: 'order', kind, animal, items: [], text: '' };
    if (kind === 'sum' || kind === 'minus' || kind === 'three') return Object.assign(o, freshSum(() => worked(kind, foods[0], diff, rng)));
    do { o.items = several(foods.slice(0, kind === 'trio' ? 3 : 2), diff, rng); }
    while (o.items.reduce((s, x) => s + x.n, 0) < 3);
    o.memory = kind === 'memory';
    return o;
  };

  /* ---- Errands: load on the farm, drive to the village, hand over where it belongs. ----
   * name    presents, the houses are signed МАМА, ТАТО, БАБА...
   * letter  parcels, a house for every first letter
   * number  parcels with a sum, the houses are numbered
   * taxi    passengers go home: read the word under the roof
   * market  sell several foods and count them all together
   * `stops` go one after another: what is handed over and the sign of the right house. */
  const PEOPLE = ['МАМА', 'ТАТО', 'БАБА', 'РОМЧИК'], BEASTS = ['КІТ', 'ПЕС', 'ЛЕВ', 'ЛИС', 'СОВА', 'СЛОН', 'ВОВК'];
  /* who gets what, the recordings that open and close the story */
  Plan.STORIES = [
    { to: ['БАБА'], foods: ['apple'], text: 'Відвези яблучка бабі!', say: ['Несемо гостинець!'], done: 'Яблука на місці! Буде яблучний пиріг!' },
    { to: ['МАМА'], foods: ['flower'], text: 'Мама чекає на квіти!', say: ['Мама чекає на квіти! Поїхали по букет!'], done: 'Який букет! Мама усміхається!' },
    { to: ['ТАТО'], foods: ['tool'], text: 'Тато просить інструменти!', say: ['Тато просить привезти інструменти з гаража!'], done: 'Інструменти в тата! Майструємо разом!' },
    { to: ['БАБА'], foods: ['potato', 'cabbage', 'carrot'], text: 'Баба варить борщ!', say: ['Бабуся просить зібрати врожай на городі!'], done: 'Врожай зібрано! Буде смачний борщ!' },
    { gifts: true, foods: ['apple', 'carrot', 'corn'], text: 'Відвези гостинці!', say: ['Несемо гостинець!'], done: 'Дякуємо за гостинець!' },
    { to: ['МАМА'], foods: ['egg'], text: 'Збери яєчка для мами!', say: ['Збери яєчка для мами!|Несемо гостинець!'], done: 'Дякуємо за яєчка!|Дякуємо за гостинець!' },
    { to: ['БАБА'], foods: ['mail'], text: 'Відвези бабі листи!', say: ['Відвеземо бабусі листа!'], done: 'Лист доставлено! Бабуся радіє!' },
    { to: ['БАБА'], foods: ['milk'], text: 'Відвези бабі молоко!', say: ['Відвези бабі молоко!|Несемо гостинець!'], done: 'Дякуємо за молоко!|Дякуємо за гостинець!' },
    { to: ['БАБА'], foods: ['wool'], text: 'Відвези бабі вовну!', say: ['Відвези бабі вовну!|Несемо гостинець!'], done: "Баба зв'яже теплі шкарпетки!|Дякуємо за гостинець!" },
    { to: ['БАБА'], foods: ['cabbage', 'corn', 'carrot'], text: 'Баба готує салат!', say: ['Веземо овочі з ферми до бабусі!'], done: 'Овочі в бабусі! Буде салат!' },
  ];
  const street = (want, pool, diff, rng) => shuffled([...want, ...shuffled(pool.filter((x) => !want.includes(x)), rng).slice(0, Math.max(0, (diff < 3 ? 3 : 4) - want.length))], rng);
  Plan.errand = function (kind, diff, turn, rng) {
    const e = { type: 'errand', kind, items: [], text: '', stops: [], houses: [] };
    if (kind === 'name') {
      const story = Plan.STORIES[turn % Plan.STORIES.length], pool = diff < 2 ? PEOPLE : PEOPLE.concat(BEASTS.slice(0, diff < 4 ? 4 : 7));
      Object.assign(e, { title: story.text, say: story.say, done: story.done });
      if (story.foods.length === 1) Object.assign(e, worked(diff < 1 ? 'sum' : diff < 3 ? pick2(rng) : 'three', story.foods[0], Math.min(diff, 3), rng));
      else e.items = several(shuffled(story.foods, rng).slice(0, diff < 2 ? 2 : 3), diff, rng);
      const to = story.gifts ? shuffled(pool, rng).slice(0, e.items.length) : story.to;
      if (story.gifts) e.stops = e.items.map((i, k) => ({ items: [i], text: to[k], want: to[k] }));
      else e.stops = [{ items: e.items, text: to[0], want: to[0] }];
      e.houses = street(to, pool, diff, rng).map((label) => ({ label, who: WHO[label], open: diff < 2 })); // open: the face is in the window
      return e;
    }
    if (kind === 'market') {
      e.items = several(shuffled(Plan.FOODS, rng).slice(0, diff < 3 ? 2 : 3), diff, rng);
      const nums = e.items.map((i) => i.n), v = nums.reduce((a, b) => a + b);
      return Object.assign(e, { title: 'Відвези врожай на базар!', say: ['Збери врожай!', 'Відвези на базар...'], done: 'На базарі всі раді!|Оце так!', sum: nums.join(' + '), ask: spoken(nums), v: String(v), wrong: near(v, 1, 2, rng) });
    }
    const n = diff < 2 ? 2 : 3;
    if (kind === 'taxi') {
      const all = Plan.words(diff).filter((w) => PEOPLE.includes(w[0]) || BEASTS.includes(w[0]) || w[0] === 'КОЗА'), riders = shuffled(all, rng).slice(0, n);
      e.items = riders.map((w) => ({ food: 'who:' + w[1], n: 1 }));
      e.stops = riders.map((w, i) => ({ items: [e.items[i]], word: w, want: w[0] }));
      e.houses = street(riders.map((w) => w[0]), all.map((w) => w[0]), diff, rng).map((label) => ({ label }));
      return Object.assign(e, { title: 'Відвези пасажирів додому!', say: ['Забери пасажирів!'], done: 'Усі пасажири на місцях! Дякують водію!' });
    }
    e.items = [{ food: 'parcel', n }];
    if (kind === 'letter') {
      const seen = new Set(), words = shuffled(Plan.words(diff), rng).filter((w) => !seen.has(w[0][0]) && seen.add(w[0][0])).slice(0, n);
      e.stops = words.map((w) => ({ items: [{ food: 'parcel', n: 1 }], word: w, want: w[0][0] }));
      e.houses = street(words.map((w) => w[0][0]), strange(words.map((w) => w[0]).join('')), diff, rng).map((label) => ({ label }));
      return Object.assign(e, { title: 'Розвези посилки за літерою!', say: ['Розвези посилки за літерою!'], done: 'Дякуємо за гостинець!' });
    }
    const sums = new Map();
    while (sums.size < n) {
      const v = int(3, [6, 8, 10, 10, 10, 10][diff], rng), nums = parts(v, diff > 2 && v > 4 && rng() < 0.5 ? 3 : 2, rng);
      sums.set(v, nums);
    }
    e.stops = [...sums].map(([v, nums]) => ({ items: [{ food: 'parcel', n: 1 }], text: nums.join(' + '), ask: spoken(nums), want: String(v) }));
    e.houses = street([...sums.keys()].map(String), Array.from({ length: 10 }, (_, i) => String(i + 1)), diff, rng).map((label) => ({ label }));
    return Object.assign(e, { title: 'Розвези посилки!', say: ['Розвези посилки!'], done: 'Усе доставлено!|Дякуємо за гостинець!' });
  };
  const pick2 = (rng) => one(['sum', 'minus'], rng);

  /* ---- Errands on the farm itself. ---- */
  /* the dog's toy lies under a flag with the right number */
  Plan.hide = function (diff, turn, rng) {
    if (turn % 3 === 1) { // a kitten under the first letter of a word
      const w = freshWord(Plan.words(diff), rng), v = w[0][0], beds = shuffled(Plan.FOODS, rng);
      return {
        type: 'hide', toy: 'kitten', who: '🐈', title: 'Знайди кошеня!', say: [], ask: [Plan.wordKey(w), 'Яка перша літера?'].filter(Boolean), done: 'Кошеня врятовано! Воно муркоче: няв!',
        text: '', word: w, v, flags: shuffled([v, ...others(w[0], 3, rng)], rng).map((n, i) => ({ n, food: beds[i] })),
      };
    }
    const v = int(3, [6, 8, 10, 10, 10, 10][diff], rng), nums = parts(v, diff > 3 && v > 4 ? 3 : 2, rng);
    const flags = shuffled([String(v), ...near(v, 1, 3, rng)], rng), beds = shuffled(Plan.FOODS, rng);
    const toy = turn % 3 ? { toy: 'bone', title: 'Песик закопав кісточку!', say: ['Песик закопав кісточку в полі! Знайдімо її!'], done: 'Кісточка знайшлася! Песик гризе щасливий!' }
      : { toy: 'ball', title: 'Песик загубив мʼячик!', say: ["Песик загубив свій м'ячик! Допоможи знайти!"], done: "М'ячик знайшовся! Песик стрибає від щастя!" };
    return { type: 'hide', ...toy, text: nums.join(' + '), ask: spoken(nums), v: String(v), flags: flags.map((n, i) => ({ n, food: beds[i] })) };
  };
  /* somebody small sits in a box and calls its mother */
  /* three buds, each wants its own number of drops */
  Plan.water = (diff, rng) => ({
    type: 'water', title: 'Полий квіти!', say: ['Полий квіти!'], done: 'Квіти политі! Як гарно пахнуть!',
    pots: [0, 0, 0].map(() => { const n = int(diff < 2 ? 1 : 2, 3 + (diff > 3), rng); return { n, text: diff < 2 ? String(n) : parts(n, 2, rng).join(' + ') }; }),
  });
  Plan.baby = (rng) => ({ type: 'baby', animal: one(Object.keys(Plan.DIET), rng) });

  /* ---- One question, the answers stand on wooden signs. ---- */
  Plan.sum = (diff, rng) => freshSum(() => question(diff, rng));
  function question(diff, rng) {
    const kind = one([['plus'], ['plus', 'minus'], ['plus', 'minus', 'gap'], ['three', 'minus', 'gap'], ['three', 'minus', 'gap'], ['three', 'three', 'minus']][diff], rng);
    let text, v, say;
    if (kind === 'minus') {
      const a = int(3, diff < 2 ? 7 : 10, rng), b = int(1, Math.min(diff < 2 ? 3 : 5, a - 1), rng);
      text = a + ' − ' + b + ' = ?'; v = a - b;
      say = ['Скільки буде', a + ' мінус', b + '?'];
    } else {
      const all = int(3, [6, 8, 10, 10, 10, 10][diff], rng), nums = parts(kind === 'three' ? Math.max(4, all) : all, kind === 'three' ? 3 : 2, rng);
      v = nums.reduce((a, b) => a + b);
      if (kind === 'gap') { text = nums[0] + ' + ? = ' + v; v = nums[1]; say = ['Ой! Цифра загубилась! Яка це цифра?']; }
      else { text = nums.join(' + ') + ' = ?'; say = spoken(nums); }
    }
    return { type: 'signs', kind: 'math', v: String(v), wrong: near(v, 1, 3, rng), say, text, done: text.replace('?', v) };
  }
  Plan.missing = function (diff, rng) {
    const w = freshWord(Plan.words(diff), rng);
    const at = diff ? int(0, w[0].length - 1, rng) : int(0, 1, rng), v = w[0][at];
    return {
      type: 'signs', kind: 'letter', v, wrong: others(w[0], 3, rng), say: at ? ['У слові бракує літери!|Склади слово!', 'Знайди літеру й відвези!'] : ['Яка перша літера?'], word: w,
      pic: w[1], slots: w[0].split('').map((c, i) => (i === at ? '' : c)), now: at,
    };
  };
  const STEPS = Plan.STEPS = [[1], [1, -1], [1, -1, 2], [2, -1, -2], [2, -2], [2, -2, 5]];
  Plan.row = function (diff, rng) {
    const len = 5, step = one(STEPS[diff], rng), s = Math.abs(step), span = s * (len - 1);
    const top = s === 5 ? 25 : diff > 4 && rng() < 0.4 ? 14 : 10, grid = s === 5 ? 5 : 1; // past ten only now and then
    const first = (step > 0 ? 0 : span) + int(1, Math.floor((top - span) / grid), rng) * grid;
    const list = Array.from({ length: len }, (_, i) => first + step * i), now = diff ? int(1, 4, rng) : 4, v = list[now];
    return {
      type: 'signs', kind: 'number', v: String(v), wrong: near(v, step, 3, rng), step,
      say: [now === 4 ? 'Яка цифра йде далі?' : 'Ой! Цифра загубилась! Яка це цифра?'], slots: list.map((x, i) => (i === now ? '' : String(x))), now,
    };
  };

  /* ---- Longer puzzles. ---- */
  Plan.word = function (diff, rng) {
    const w = freshWord(Plan.words(diff), rng), n = w[0].length;
    return { type: 'word', word: w, signs: shuffled([...w[0], ...others(w[0], n === 6 ? 0 : diff < 1 ? 1 : 2, rng)], rng), say: [Plan.wordKey(w), 'Склади слово!'].filter(Boolean) };
  };
  /* the animals speak in turn, the child repeats */
  Plan.echo = function (len, rng) {
    const all = Object.keys(Plan.DIET), list = [];
    while (list.length < len) { const a = one(all, rng); if (a !== list[list.length - 1]) list.push(a); }
    return { type: 'echo', list };
  };
  const PATTERNS = [['AB', 'AAB'], ['AAB', 'ABB', 'ABC'], ['ABC', 'ABB', 'AABB'], ['AABB', 'ABAC', 'ABC'], ['ABAC', 'AABC', 'ABBC'], ['ABAC', 'ABCB', 'AABC', 'ABBC']];
  Plan.pattern = function (diff, rng) {
    const p = one(PATTERNS[diff], rng), f = shuffled(Plan.FOODS, rng), shown = p.length * 2 - (p.length === 4 ? 1 : 0);
    const list = Array.from({ length: shown + (p.length === 4 ? 1 : 2) }, (_, i) => f['ABC'.indexOf(p[i % p.length])]);
    return { type: 'pattern', list, shown };
  };
  /* everybody gets the same: [animals, pieces for each]. They go one after another:
   * sharing ends every fourth round and is the puzzle of every eleventh, `shared` counts those before this round. */
  const FEW = [[2, 3], [2, 2], [2, 4]], SOME = [[2, 3], [2, 5], [3, 2], [2, 4], [2, 2]], MANY = [[3, 3], [2, 5], [3, 2], [2, 4], [2, 3]];
  const shared = () => Math.floor((round + 1) / 4) + Math.floor((round + 4) / 11) - Math.floor((round + 37) / 44);
  const SHARES = [FEW, SOME, SOME, MANY, MANY, MANY];
  Plan.share = function (diff, rng) {
    const list = SHARES[diff], [who, each] = list[shared() % list.length];
    return { type: 'share', food: one(Plan.FOODS, rng), animals: shuffled(Object.keys(Plan.DIET), rng).slice(0, who), each, total: who * each };
  };
  /* the fed animals line up for the parade by their numbers */
  Plan.lineup = function (animals, diff, rng) {
    const top = diff < 1 ? 7 : diff > 4 && rng() < 0.4 ? 15 : 10, down = diff > 1 && rng() < 0.5, set = new Set();
    while (set.size < animals.length) set.add(int(1, top, rng));
    const nums = shuffled([...set], rng);
    return { type: 'lineup', down, labels: animals.map((a, i) => ({ animal: a, n: nums[i] })), order: nums.slice().sort((a, b) => (down ? b - a : a - b)) };
  };

  Plan.FINISH = ['lineup', 'word', 'share', 'echo'];
  /* 9, 5, 11 and the 4 missions have no common divisor, so rounds do not repeat each other; one ride to the village in each */
  Plan.VILLAGE = ['name', 'market', 'taxi', 'name', 'letter', 'name', 'market', 'number', 'name'];
  Plan.NEAR = ['hide', 'baby', 'water', 'hide', 'baby'];
  Plan.PUZZLES = ['letter', 'pattern', 'math', 'echo', 'letter', 'number', 'share', 'math', 'word', 'number', 'pattern'];
  /* A round is short, the variety comes from round to round:
   * an animal to feed, a trip to the village, one puzzle, an errand on the farm, a mission before the parade. */
  Plan.create = function (level, diff, last, rng) {
    rng = rng || Math.random;
    round = level;
    diff = Math.max(0, Math.min(Plan.TOP, diff | 0));
    let who = shuffled(Object.keys(Plan.DIET), rng);
    if (who[0] === last) who.push(who.shift());
    who = who.slice(0, 5); // one is fed, all five march
    const finish = Plan.FINISH[level % Plan.FINISH.length], turn = level % 9, far = Plan.VILLAGE[turn];
    const story = Math.floor(level / 9) * 4 + Plan.VILLAGE.slice(0, turn).filter((k) => k === 'name').length;
    const make = (k, big) => (k === 'lineup' ? Plan.lineup(who, diff, rng)
      : k === 'echo' ? Plan.echo(3 + (diff >> 1) + (big ? 1 : 0), rng)
      : k === 'letter' ? Plan.missing(diff, rng) : k === 'math' ? Plan.sum(diff, rng) : k === 'number' ? Plan.row(diff, rng)
      : k === 'word' ? Plan.word(diff, rng) : k === 'share' ? Plan.share(diff, rng) : Plan.pattern(diff, rng));
    const next = Plan.PUZZLES[level % 11], puzzle = next === finish ? 'letter' : next;
    const spot = level % 5, close = Plan.NEAR[spot];
    return {
      finish, march: who,
      steps: [Plan.order(ORDERS[diff][level % 3], who[0], diff, rng), Plan.errand(far, diff, story, rng), make(puzzle),
        close === 'hide' ? Plan.hide(diff, Math.floor(level / 5) * 2 + (spot ? 1 : 0), rng) : close === 'water' ? Plan.water(diff, rng) : Plan.baby(rng),
        Object.assign(make(finish, true), { finish: true })],
    };
  };

  root.FarmPlan = Plan;
  if (typeof module !== 'undefined' && module.exports) module.exports = Plan;
})(typeof window !== 'undefined' ? window : {});
