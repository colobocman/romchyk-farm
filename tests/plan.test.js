// node tests/plan.test.js
const fs = require('fs'), path = require('path');
const Plan = require('../plan.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, bad = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL: ' + name); } };
const value = (x) => x.replace(/ /g, '').split('+').reduce((a, y) => a + y.split('−').reduce((m, z, i) => (i ? m - z : +z), 0), 0);
const win = {}; new Function('window', read('letters-voice.js'))(win);
const html = ['index.html', 'errands.js', 'road.js'].map(read).join('\n'), keys = new Set();

const goods = [...Plan.FOODS, 'flower', 'tool', 'parcel', 'milk', 'egg', 'wool', 'mail'];
const noTwin = (word, signs) => !(word.includes('І') && signs.includes('И')) && !(word.includes('И') && signs.includes('І')); // КІТ і КИТ
const total = (items) => items.reduce((a, i) => a + i.n, 0);
let big = 0, numbers = 0; // скільки чисел понад десять показує гра
const num = (list) => list.forEach((x) => { numbers++; if (+x > 10) big++; });
const example = (w, text, v, diff) => {
  const terms = text.split(/ [+−] /).map(Number);
  num(terms);
  check(w + ': ' + text, value(text) === +v && terms.every((x) => x >= 1 && x <= 10) && +v >= 1 && +v <= 10);
  check(w + ': три числа лише згодом: ' + text, terms.length === 2 || (terms.length === 3 && diff > 2));
};

for (let diff = 0; diff <= Plan.TOP; diff++) for (let level = 0; level < 200; level++) {
  const w = 'складність ' + diff + ' рівень ' + level, p = Plan.create(level, diff, 'cow');
  const orders = p.steps.filter((s) => s.type === 'order');
  check(w + ': одна голодна тваринка', orders.length === 1 && orders[0].animal !== 'cow');
  check(w + ': на параді п’ятеро', new Set(p.march).size === 5 && orders.every((o) => p.march.includes(o.animal)));
  check(w + ': три серця', p.steps.filter((s) => ['order', 'errand', 'hide', 'baby', 'water'].includes(s.type)).length === 3);
  check(w + ': місія в кінці', p.steps.length === 5 && p.steps[4].finish && p.steps[4].type === p.finish && p.steps[2].type !== p.finish && p.finish === Plan.FINISH[level % 4]);
  for (const s of p.steps) {
    [...(s.say || []), ...(s.ask || [])].forEach((k) => keys.add(k));
    if (s.done && s.type !== 'signs') keys.add(s.done);
    if (s.word) check(w + ': слово коротке й знайоме ' + s.word[0], Plan.words(diff).includes(s.word));
    if (s.type === 'order' || s.type === 'errand') {
      const all = total(s.items);
      check(w + ': їжа', s.items.every((i) => i.n > 0 && (s.animal ? Plan.DIET[s.animal] : goods).includes(i.food) || (s.kind === 'taxi' && /^who:./.test(i.food))) && new Set(s.items.map((i) => i.food)).size === s.items.length);
      check(w + ': скільки штук ' + all, all >= 2 && all <= 10);
      if (s.text) { example(w, s.text, all, diff); check(w + ': одна страва', s.items.length === 1); }
    }
    if (s.type === 'errand' && s.kind === 'market') {
      example(w, s.sum, s.v, diff);
      check(w + ': мішечки', total(s.items) === +s.v && new Set([s.v, ...s.wrong]).size === 3 && s.wrong.every((x) => +x >= 1 && +x <= 10));
    } else if (s.type === 'errand') {
      const signs = s.houses.map((h) => h.label);
      check(w + ': будинки ' + signs, new Set(signs).size === signs.length && signs.length === (diff < 3 ? 3 : 4) && s.stops.every((x) => signs.includes(x.want)));
      check(w + ': усе розвезено', total(s.stops.flatMap((x) => x.items)) === total(s.items) && new Set(s.stops.map((x) => x.want)).size === s.stops.length);
      if (s.kind === 'number') s.stops.forEach((x) => { example(w, x.text, x.want, diff); x.ask.forEach((k) => keys.add(k)); });
      if (s.kind === 'letter') s.stops.forEach((x) => check(w + ': перша літера ' + x.word[0], x.word[0][0] === x.want && Plan.words(diff).includes(x.word)));
      if (s.kind === 'taxi') s.stops.forEach((x) => check(w + ': пасажир ' + x.want, x.word[0] === x.want && x.items[0].food === 'who:' + x.word[1] && Plan.words(diff).includes(x.word)));
      if (s.kind === 'name') check(w + ': є господар', s.houses.every((h) => h.who) && (diff > 1 || signs.every((x) => ['МАМА', 'ТАТО', 'БАБА', 'РОМЧИК'].includes(x))));
    } else if (s.type === 'hide') {
      if (s.word) check(w + ': перша літера', s.word[0][0] === s.v && s.flags.every((f) => f.n === s.v || !s.word[0].includes(f.n)) && noTwin(s.word[0], s.flags.map((f) => f.n)));
      else example(w, s.text, s.v, diff);
      check(w + ': прапорці', s.flags.length === 4 && s.flags.filter((f) => f.n === s.v).length === 1 && new Set(s.flags.map((f) => f.food)).size === 4 && new Set(s.flags.map((f) => f.n)).size === 4);
    } else if (s.type === 'water') s.pots.forEach((p) => { num([p.n]); check(w + ': краплинки ' + p.text, p.n >= 1 && p.n <= 4 && value(p.text) === p.n); });
    else if (s.type === 'baby') check(w + ': малюк', !!Plan.DIET[s.animal]);
    else if (s.type === 'signs') {
      check(w + ': таблички', s.wrong.length === 3 && new Set([s.v, ...s.wrong]).size === 4);
      if (/\d/.test(s.v)) check(w + ': 1..25', [s.v, ...s.wrong].every((v) => +v >= 1 && +v <= 25));
      if (s.done) { const [a, b] = s.done.split(' = '); example(w, a, b, diff); }
      if (s.kind === 'letter') check(w + ': пропущена літера', s.word[0][s.now] === s.v && s.wrong.every((c) => !s.word[0].includes(c)) && noTwin(s.word[0], s.wrong));
      if (s.step) { const r = s.slots.map((x) => +(x || s.v)); num(r); check(w + ': ряд ' + r, r.every((x, i) => x >= 1 && x <= (diff < 5 ? 10 : 25) && (!i || x - r[i - 1] === s.step))); }
    } else if (s.type === 'word') {
      const left = s.signs.slice();
      check(w + ': вистачає літер', [...s.word[0]].every((c) => { const i = left.indexOf(c); left.splice(i, 1); return i >= 0; }) && s.signs.length <= 7 && noTwin(s.word[0], s.signs));
    } else if (s.type === 'echo') check(w + ': луна', s.list.length >= 3 && s.list.length <= 6 && s.list.every((k, i) => Plan.DIET[k] && k !== s.list[i - 1]));
    else if (s.type === 'pattern') check(w + ': візерунок', s.list.every((k) => Plan.FOODS.includes(k)) && s.list.length - s.shown >= 1 && s.list.length <= 8);
    else if (s.type === 'share') check(w + ': порівну', s.total === s.each * s.animals.length && s.total <= 10 && new Set(s.animals).size === s.animals.length);
    else if (s.type === 'lineup') {
      const v = s.labels.map((l) => l.n);
      num(v);
      check(w + ': шикування', new Set(v).size === 5 && v.every((x) => x >= 1 && x <= (diff < 5 ? 10 : 20)) && s.order.every((x, i) => !i || (s.down ? x < s.order[i - 1] : x > s.order[i - 1])) && s.labels.every((l) => p.march.includes(l.animal)));
    } else check(w + ': невідоме завдання ' + s.type, s.type === 'order');
  }
}
check('числа понад десять трапляються зрідка: ' + big + ' з ' + numbers, big / numbers < 0.05);
// ділимо щоразу інакше, приклади не повторюються поспіль
for (let diff = 0; diff <= Plan.TOP; diff++) {
  const shares = [], sums = [];
  for (let level = 0; level < 88; level++) Plan.create(level, diff, '').steps.forEach((s) => {
    if (s.type === 'share') shares.push(s.total + ':' + s.animals.length);
    if (s.kind === 'math' || (s.type === 'order' && s.text)) sums.push(s.text.split(' = ')[0]);
  });
  check(diff + ': ділення різні ' + shares, new Set(shares).size >= 3 && shares.every((x, i) => x !== shares[i - 1]));
  check(diff + ': приклади різні ' + sums, sums.filter((x, i) => sums.slice(Math.max(0, i - 3), i).includes(x)).length <= 1);
}
// за довгу гру трапляється все
const met = new Set();
for (let level = 0; level < 12; level++) Plan.create(level, 0, '').steps.forEach((s) => met.add(s.type + (s.kind && s.type !== 'order' ? ':' + s.kind : '')));
check('за дюжину раундів трапляється кожна справа: ' + [...met].join(), ['order', 'errand:name', 'errand:market', 'errand:taxi', 'errand:letter', 'errand:number', 'hide', 'baby', 'water', 'signs:letter', 'signs:math', 'signs:number', 'pattern', 'echo', 'share', 'word', 'lineup'].every((k) => met.has(k)));
check('слова на 3–4 літери', Plan.WORDS.every((w) => (w[0].length >= 3 && w[0].length <= 4) || w[0] === 'РОМЧИК'));
check('без вправності слів теж більшає', Plan.words(0, 6).length === 9 && Plan.words(0, 40).length === Plan.WORDS.length && [0, 1, 2, 3, 4].every((l) => Plan.words(0, l).length === 4));
check('починаємо з рідних', Plan.words(0, 0).map((w) => w[0]).join() === 'МАМА,ТАТО,БАБА,РОМЧИК');

// --- озвучка: кожен запис, який може попросити гра, є у файлі ---
Plan.WORDS.forEach((w) => { if (Plan.wordKey(w)) keys.add(Plan.wordKey(w)); [...w[0]].forEach((c) => keys.add(c)); });
for (let i = 1; i <= 10; i++) keys.add(i + '!');
for (const m of html.matchAll(/two: '([^']+)', three: '([^']+)'/g)) { keys.add(m[1] + '!'); keys.add(m[2] + '!'); }
for (const m of html.matchAll(/name: '([а-яіїєґ]+)', acc: '([^']+)'/g)) {
  const food = html.slice(m.index - 40, m.index).includes('🥕') || !/key: '/.test(html.slice(m.index - 60, m.index));
  keys.add(`Натисни на ${m[2]}!`);
  if (food) { keys.add(`Це ${m[1]}!`); keys.add(m[2] + '!'); } else keys.add(m[1][0].toUpperCase() + m[1].slice(1) + ' хоче...');
}
for (const m of html.matchAll(/(?:clip|soundLine): '([^']+)'/g)) keys.add(m[1]);
for (const m of html.matchAll(/(?:Letters|Voice)\.(?:say|clips)\((.*)/g)) for (const q of m[1].matchAll(/'([А-ЯІЇЄҐ][^'<]*(?:!|\?|\.\.\.))'/g)) if (!/А тепер ти|Склади слово!|^Що далі|^Поділи|<|\\|/.test(q[1])) keys.add(q[1]);
// Ці записи ще попереду (tools/build_voice.py назве їх і сам додасть, щойно з'являться): доти гра показує їх мовчки.
const LATER = ['Дивись, село стало гарнішим!', 'Скільки всього на прилавку?', 'Машину завантажено! Їдемо!', 'Натисни на стрілку, їдемо в село!', 'Під яким прапорцем?', 'Слухай і повтори!', 'Хто там у коробці?', 'Баба!', 'Риба!', 'Жук!', 'Коза!', 'Сік!', 'Мед!', 'Гриб!', 'Сніг!', 'Відвези на базар...', 'Знайди літеру й відвези!', 'Відвези малюка до мами!', 'Прочитай, кому це!|Прочитай слово!'];
const silent = [...keys].filter((k) => !k.split('|').some((x) => win.LETTER_CLIPS[x]) && !LATER.includes(k));
check('усе озвучено: ' + silent.join(' | '), !silent.length);
check('імен у записах немає', !Object.keys(win.LETTER_CLIPS).some((k) => /Ромч/.test(k)));
check('системного голосу немає', !/speechSynthesis\s*[.(]|SpeechSynthesisUtterance/.test(html));
const sw = read('sw.js');
for (const m of html.matchAll(/<script src="([^"]+)"/g)) check('у кеші ' + m[1], sw.includes("'./" + m[1] + "'"));

console.log(bad ? bad + ' FAILED of ' + n : n + ' checks OK');
process.exit(bad ? 1 : 0);
