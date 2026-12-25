// node tests/plan.test.js
const fs = require('fs'), path = require('path');
const Plan = require('../plan.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, bad = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL: ' + name); } };
const value = (x) => x.replace(/ /g, '').split('+').reduce((a, y) => a + y.split('−').reduce((m, z, i) => (i ? m - z : +z), 0), 0);
const win = {}; new Function('window', read('letters-voice.js'))(win);
const html = read('index.html'), keys = new Set();

for (let diff = 0; diff <= Plan.TOP; diff++) for (let level = 0; level < 200; level++) {
  const w = 'складність ' + diff + ' рівень ' + level, p = Plan.create(level, diff, 'cow');
  const orders = p.steps.filter((s) => s.type === 'order');
  check(w + ': п’ять різних тваринок', new Set(orders.map((o) => o.animal)).size === 5 && orders[0].animal !== 'cow');
  check(w + ': три головоломки й місія в кінці', p.steps.length === 9 && p.steps[8].finish && p.steps[8].type === p.finish && p.finish === Plan.FINISH[level % 4]);
  for (const s of p.steps) {
    (s.say || []).forEach((k) => keys.add(k));
    if (s.type === 'order') {
      const all = s.items.reduce((a, i) => a + i.n, 0);
      check(w + ': їжа для ' + s.animal, s.items.every((i) => i.n > 0 && Plan.DIET[s.animal].includes(i.food)) && new Set(s.items.map((i) => i.food)).size === s.items.length);
      check(w + ': скільки штук ' + all, all >= 3 && all <= 10);
      if (s.text) check(w + ': ' + s.text, value(s.text) === all && s.items.length === 1);
    } else if (s.type === 'signs') {
      check(w + ': таблички', s.wrong.length === 3 && new Set([s.v, ...s.wrong]).size === 4);
      if (/\d/.test(s.v)) check(w + ': 1..50', [s.v, ...s.wrong].every((v) => +v >= 1 && +v <= 50));
      if (s.done) { const [a, b] = s.done.split(' = '); check(w + ': ' + s.done, value(a) === +b && +b <= 20); }
      if (s.word) check(w + ': слово', s.word[0][s.now] === s.v && s.wrong.every((c) => !s.word[0].includes(c)));
      if (s.step) { const r = s.slots.map((x) => +(x || s.v)); check(w + ': ряд', r.every((x, i) => x >= 1 && x <= 50 && (!i || x - r[i - 1] === s.step))); }
    } else if (s.type === 'word') {
      const left = s.signs.slice();
      check(w + ': вистачає літер', [...s.word[0]].every((c) => { const i = left.indexOf(c); left.splice(i, 1); return i >= 0; }) && s.signs.length <= 7);
    } else if (s.type === 'echo') check(w + ': луна', s.list.length >= 3 && s.list.length <= 6 && s.list.every((k, i) => Plan.DIET[k] && k !== s.list[i - 1]));
    else if (s.type === 'pattern') check(w + ': візерунок', s.list.every((k) => Plan.FOODS.includes(k)) && s.list.length - s.shown >= 1 && s.list.length <= 8);
    else if (s.type === 'share') check(w + ': порівну', s.total === s.each * s.animals.length && s.total <= 12 && new Set(s.animals).size === s.animals.length);
    else if (s.type === 'lineup') {
      const v = s.labels.map((l) => l.n);
      check(w + ': шикування', new Set(v).size === 5 && v.every((x) => x >= 1 && x <= 50) && s.order.every((x, i) => !i || (s.down ? x < s.order[i - 1] : x > s.order[i - 1])) && s.labels.every((l) => orders.some((o) => o.animal === l.animal)));
    } else check(w + ': невідоме завдання ' + s.type, false);
  }
}

// --- озвучка: кожен запис, який може попросити гра, є у файлі ---
Plan.WORDS.forEach((w) => { keys.add(Plan.wordKey(w)); [...w[0]].forEach((c) => keys.add(c)); });
for (let i = 1; i <= 10; i++) keys.add(i + '!');
for (const m of html.matchAll(/two: '([^']+)', three: '([^']+)'/g)) { keys.add(m[1] + '!'); keys.add(m[2] + '!'); }
for (const m of html.matchAll(/name: '([а-яіїєґ]+)', acc: '([^']+)'/g)) {
  const food = html.slice(m.index - 40, m.index).includes('🥕') || !/key: '/.test(html.slice(m.index - 60, m.index));
  keys.add(`Натисни на ${m[2]}!`);
  if (food) { keys.add(`Це ${m[1]}!`); keys.add(m[2] + '!'); } else keys.add(m[1][0].toUpperCase() + m[1].slice(1) + ' хоче...');
}
for (const m of html.matchAll(/(?:clip|soundLine): '([^']+)'/g)) keys.add(m[1]);
for (const m of html.matchAll(/(?:Letters|Voice)\.(?:say|clips)\((.*)/g)) for (const q of m[1].matchAll(/'([А-ЯІЇЄҐ][^'<]*(?:!|\?|\.\.\.))'/g)) if (!/А тепер ти|Склади слово!|^Що далі|^Поділи/.test(q[1])) keys.add(q[1]);
const silent = [...keys].filter((k) => !win.LETTER_CLIPS[k]);
check('усе озвучено: ' + silent.join(' | '), !silent.length);
check('імен у записах немає', !Object.keys(win.LETTER_CLIPS).some((k) => /Ромч/.test(k)));
check('системного голосу немає', !/speechSynthesis\s*[.(]|SpeechSynthesisUtterance/.test(html));
const sw = read('sw.js');
for (const m of html.matchAll(/<script src="([^"]+)"/g)) check('у кеші ' + m[1], sw.includes("'./" + m[1] + "'"));

console.log(bad ? bad + ' FAILED of ' + n : n + ' checks OK');
process.exit(bad ? 1 : 0);
