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

  /* word, picture, recording (when it is not «Слово!») */
  Plan.WORDS = [
    ['СОВА', '🦉'], ['ВОВК', '🐺'], ['ВОДА', '💧'], ['ЗИМА', '❄️'], ['СЛОН', '🐘'], ['ГОРИ', '⛰️', 'Гори'], ['ДЖИП', '🚙', 'Джип'],
    ['КАВУН', '🍉'], ['ЛИМОН', '🍋'], ['ПЕСИК', '🐶', 'Песик'], ['КОТИК', '🐱', 'Котик'], ['ПОТЯГ', '🚂', 'Потяг'], ['ЛІТАК', '✈️'], ['ТАКСІ', '🚕', 'Таксі'],
    ['КОРОВА', '🐮'], ['ДЕРЕВО', '🌳'], ['ЗАЙЧИК', '🐰', 'Зайчик'], ['РАКЕТА', '🚀'],
  ];
  Plan.wordKey = (w) => w[2] || w[0][0] + w[0].slice(1).toLowerCase() + '!';

  const int = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
  const one = (list, rng) => list[Math.floor(rng() * list.length)];
  const shuffled = Plan.shuffled = function (list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  /* numbers that look right but are not: neighbours, a ten off, a step off */
  function near(v, step, count, rng) {
    const s = Math.abs(step);
    const list = [v + 1, v - 1, v + 2, v - 2, ...(v < 3 ? [v + 3] : []), ...(s > 2 ? [v + s - 1, v - s + 1] : []), ...(v > 12 ? [v - 10, v + 10] : [])];
    return [...new Set(shuffled(list, rng))].filter((x) => x >= 1 && x <= 50 && x !== v).slice(0, count).map(String);
  }
  const POPULAR = 'ОАМТНРСІКЛПЕВИДУЯЗБГЧ'.split('');
  const others = (word, count, rng) => shuffled(POPULAR.filter((c) => !word.includes(c)), rng).slice(0, count);

  /* ---- Orders. The child loads the pieces and decides when it is enough. ----
   * pair   3 🥕 + 2 🍎: several foods at once
   * sum    🥕 3 + 4: work out how many
   * minus  🥕 9 − 5
   * memory the bubble closes after a few seconds, a tap on the animal opens it again */
  const ORDERS = [
    ['pair', 'pair', 'sum', 'pair', 'sum'],
    ['pair', 'sum', 'memory', 'pair', 'sum'],
    ['pair', 'sum', 'memory', 'minus', 'sum'],
    ['trio', 'sum', 'memory', 'minus', 'memory'],
    ['trio', 'sum', 'memory', 'minus', 'minus'],
    ['trio', 'three', 'memory', 'minus', 'memory'],
  ];
  Plan.order = function (kind, animal, diff, rng) {
    const foods = shuffled(Plan.DIET[animal], rng), o = { type: 'order', kind, animal, items: [], text: '' };
    if (kind === 'sum' || kind === 'minus' || kind === 'three') {
      let n;
      if (kind === 'sum') {
        n = int(diff > 2 ? 6 : 4, Math.min(8, 5 + diff), rng);
        const a = int(1, n - 1, rng);
        o.text = a + ' + ' + (n - a);
      } else if (kind === 'three') {
        n = int(6, 8, rng);
        const a = int(1, 3, rng), b = int(1, 3, rng);
        o.text = a + ' + ' + b + ' + ' + (n - a - b);
      } else {
        n = int(3, 6, rng);
        const b = int(2, [4, 4, 4, 5, 9, 12][diff], rng);
        o.text = (n + b) + ' − ' + b;
      }
      o.items = [{ food: foods[0], n }];
    } else {
      const many = kind === 'trio' || (kind === 'memory' && diff > 3) ? 3 : 2, top = many === 3 ? 3 : diff < 2 ? 3 : 4;
      do { o.items = foods.slice(0, many).map((food) => ({ food, n: int(1, top, rng) })); }
      while (o.items.reduce((s, x) => s + x.n, 0) < 4);
      o.memory = kind === 'memory';
    }
    return o;
  };

  /* ---- One question, the answers stand on wooden signs. ---- */
  Plan.sum = function (diff, rng) {
    const top = [10, 12, 15, 18, 20, 20][diff];
    const kind = one([['plus', 'plus', 'minus'], ['plus', 'minus'], ['plus', 'minus', 'gap'], ['plus', 'minus', 'gap'], ['plus', 'minus', 'gap', 'three'], ['minus', 'gap', 'three']][diff], rng);
    let text, v, say = ['Скільки буде'];
    if (kind === 'minus') {
      const a = int(5, top, rng), b = int(2, Math.min(9, a - 1), rng);
      text = a + ' − ' + b + ' = ?'; v = a - b;
      if (a <= 10) say = ['Скільки буде', a + ' мінус', b + '?'];
    } else if (kind === 'three') {
      const a = int(2, 8, rng), b = int(2, 7, rng), c = int(1, 5, rng);
      text = a + ' + ' + b + ' + ' + c + ' = ?'; v = a + b + c;
    } else {
      const a = int(2, 9, rng), b = int(1, Math.min(9, top - a), rng);
      if (kind === 'gap') { text = a + ' + ? = ' + (a + b); v = b; say = ['Ой! Цифра загубилась! Яка це цифра?']; }
      else { text = a + ' + ' + b + ' = ?'; v = a + b; say = ['Скільки буде', a + ' плюс', b + '?']; }
    }
    return { type: 'signs', kind: 'math', v: String(v), wrong: near(v, 1, 3, rng), say, text, done: text.replace('?', v) };
  };
  Plan.missing = function (diff, rng) {
    const w = one(Plan.WORDS.filter((x) => x[0].length <= 4 + diff), rng);
    const at = diff ? int(0, w[0].length - 1, rng) : int(0, 1, rng), v = w[0][at];
    return {
      type: 'signs', kind: 'letter', v, wrong: others(w[0], 3, rng), say: [at ? 'Склади слово!' : 'Яка перша літера?'], word: w,
      pic: w[1], slots: w[0].split('').map((c, i) => (i === at ? '' : c)), now: at,
    };
  };
  const STEPS = Plan.STEPS = [[2, 1, 5], [2, 5, -1], [-1, 3, -2, 5], [3, -5, 4, -2], [4, -3, 6, -5], [6, 7, -4, -3]];
  Plan.row = function (diff, rng) {
    const len = 5, step = one(STEPS[diff], rng), s = Math.abs(step), span = s * (len - 1), grid = s === 5 ? 5 : 1;
    const first = (step > 0 ? 0 : span) + int(1, Math.floor((50 - span) / grid), rng) * grid;
    const list = Array.from({ length: len }, (_, i) => first + step * i), now = diff ? int(1, 4, rng) : 4, v = list[now];
    return {
      type: 'signs', kind: 'number', v: String(v), wrong: near(v, step, 3, rng), step,
      say: [now === 4 ? 'Яка цифра йде далі?' : 'Ой! Цифра загубилась! Яка це цифра?'], slots: list.map((x, i) => (i === now ? '' : String(x))), now,
    };
  };

  /* ---- Longer puzzles. ---- */
  Plan.word = function (diff, rng) {
    const long = diff < 2 ? [4] : diff < 4 ? [5] : [5, 6];
    const w = one(Plan.WORDS.filter((x) => long.includes(x[0].length)), rng), n = w[0].length;
    return { type: 'word', word: w, signs: shuffled([...w[0], ...others(w[0], n === 6 ? 0 : n === 5 ? 1 : 2, rng)], rng), say: [Plan.wordKey(w), 'Склади слово!'] };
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
  /* everybody gets the same */
  Plan.share = function (diff, rng) {
    const who = [2, 2, 3, 3, 3, 4][diff], each = who === 2 ? int(3, 5, rng) : who === 3 ? int(2, 4, rng) : int(2, 3, rng);
    return { type: 'share', food: one(Plan.FOODS, rng), animals: shuffled(Object.keys(Plan.DIET), rng).slice(0, who), each, total: who * each };
  };
  /* the fed animals line up for the parade by their numbers */
  Plan.lineup = function (animals, diff, rng) {
    const top = [20, 30, 50, 50, 50, 50][diff], down = diff > 1 && rng() < 0.5, set = new Set();
    if (diff > 1) { const a = int(1, 4, rng), b = int(1, 4, rng); if (a !== b) { set.add(a * 10 + b); set.add(b * 10 + a); } } // 23 and 32
    while (set.size < animals.length) set.add(int(diff ? 5 : 1, top, rng));
    const nums = shuffled([...set], rng);
    return { type: 'lineup', down, labels: animals.map((a, i) => ({ animal: a, n: nums[i] })), order: nums.slice().sort((a, b) => (down ? b - a : a - b)) };
  };

  Plan.FINISH = ['lineup', 'word', 'share', 'echo'];
  /* A round: five orders, three puzzles between them, one mission before the parade. */
  Plan.create = function (level, diff, last, rng) {
    rng = rng || Math.random;
    diff = Math.max(0, Math.min(Plan.TOP, diff | 0));
    let who = shuffled(Object.keys(Plan.DIET), rng);
    if (who[0] === last) who.push(who.shift());
    who = who.slice(0, 5);
    const kinds = [ORDERS[diff][0], ...shuffled(ORDERS[diff].slice(1), rng)];
    const orders = who.map((a, i) => Plan.order(kinds[i], a, diff, rng));
    const finish = Plan.FINISH[level % Plan.FINISH.length];
    const quiz = [() => Plan.sum(diff, rng), () => Plan.missing(diff, rng), () => Plan.row(diff, rng)];
    const play = ['pattern', 'echo', 'share', 'word'].filter((k) => k !== finish);
    const make = (k, big) => (k === 'lineup' ? Plan.lineup(who, diff, rng)
      : k === 'echo' ? Plan.echo(3 + (diff >> 1) + (big ? 1 : 0), rng)
      : k === 'word' ? Plan.word(diff, rng) : k === 'share' ? Plan.share(diff, rng) : Plan.pattern(diff, rng));
    return {
      finish,
      steps: [orders[0], quiz[level % 3](), orders[1], make(play[level % play.length]), orders[2], quiz[(level + 1) % 3](), orders[3], orders[4],
        Object.assign(make(finish, true), { finish: true })],
    };
  };

  root.FarmPlan = Plan;
  if (typeof module !== 'undefined' && module.exports) module.exports = Plan;
})(typeof window !== 'undefined' ? window : {});
