/* Errands of «Весела Ферма»: whatever the child finds is loaded into the vehicle and driven
 * where it belongs: letters and numbers to the board, goods to the market, presents to a house
 * in the village, a lost toy to the dog. Loaded before the main script of index.html and uses
 * its globals only when called. What an errand asks for is made by plan.js. */
'use strict';

/* ============================== Things on board ============================== */

// Cargo besides food. A letter or a number from a sign is 'sign:А', a lost baby 'baby:cow'.
const GOODS = {
  flower: { emoji: '🌷' },
  tool: { emoji: '🔧' },
  parcel: { emoji: '📦' },
  ball: { emoji: '⚽' },
  bone: { emoji: '🦴' },
  kitten: { emoji: '🐱' },
  milk: { emoji: '🥛' },
  egg: { emoji: '🥚' },
  wool: { emoji: '🧶' },
  mail: { emoji: '✉️' },
  drop: { emoji: '💧' },
};
const thing = (key) => FOODS[key] || GOODS[key] || { emoji: key.split(':')[1] }; // a passenger is 'who:🐱'

function drawPiece(key, x, y, size, rot = 0, scl = 1) {
  const [kind, what] = key.split(':');
  if (kind === 'sign' || kind === 'coin') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scl * size / 40, scl * size / 40);
    if (kind === 'sign') {
      ctx.fillStyle = '#8a5a2b'; rr(-21, -21, 42, 42, 9); ctx.fill();
      ctx.fillStyle = '#fff3d6'; rr(-17, -17, 34, 34, 6); ctx.fill();
      label(what, 0, 2, what.length > 1 ? 23 : 29);
    } else {
      ctx.fillStyle = '#e09f00'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e09f00'; starPath(0, 0, 8); ctx.fill();
    }
    ctx.restore();
  } else if (kind === 'who') {
    drawEmoji(what, x, y, size, rot, scl);
  } else if (kind === 'baby') {
    const def = animalByKey(what).def;
    drawEmoji(def.baby || def.emoji, x, y, Math.round(size * 0.9), rot, scl);
  } else drawEmoji(thing(key).emoji, x, y, size, rot, scl);
}

/* ============================== Trips and flights ============================== */

// Where the vehicle still has to go: { at() -> point, rx, ry, act() }. It works through them in order.
let trips = [];
// Things in the air: { key, x0, y0, x1, y1, t, done }; `t` starts below zero when it waits its turn.
let flights = [];
const FLY = 0.42;

function drive(at, act, rx = 100, ry = 72) { trips.push({ at, act, rx, ry }); }

function fly(key, from, to, wait, done) {
  flights.push({ key, x0: from.x, y0: from.y, x1: to.x, y1: to.y, t: -wait, done });
}

function updateFlights(dt) {
  const landed = [];
  flights = flights.filter((f) => { f.t += dt; if (f.t < FLY) return true; landed.push(f); return false; });
  landed.forEach((f) => f.done && f.done());
}

function drawFlights() {
  for (const f of flights) {
    if (f.t < 0) continue;
    const k = f.t / FLY;
    drawPiece(f.key, lerp(f.x0, f.x1, k), lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 60, 38);
  }
}

const cargoPos = () => { const p = helperPos(); return { x: p.x, y: p.y - 24 }; };

function loadPiece(key, from) {
  helper.cargo.push(key);
  hops.push({ key, x: from.x / worldW, y: from.y / worldH, t: 0 });
  SFX.pickup();
  spawnSparkles(from.x, from.y, 8);
}

/* ============================== The board: letters, numbers, patterns ============================== */

// The vehicle stops under the board on top of the screen.
const boardPos = () => ({ x: worldW / 2, y: 146 });

// Everything on board hops into the slots `first`, `first + 1`..., then the puzzle is over.
function haulToBoard(t, first, over) {
  t.busy = true;
  drive(boardPos, () => {
    const keys = helper.cargo.slice(), from = cargoPos();
    helper.cargo = [];
    keys.forEach((key, i) => {
      const x = (t.slotX || [])[first + i];
      fly(key, from, { x: x === undefined ? worldW / 2 : x, y: 46 + safeTop }, i * 0.28, () => {
        if (miniTask !== t) return;
        t.landed++;
        SFX.countDing(t.landed);
        spawnSparkles(x === undefined ? worldW / 2 : x, 50 + safeTop, 10);
        if (i === keys.length - 1) after(0.25, () => { if (miniTask === t) over(); });
      });
    });
  }, 70, 40);
}

/* ============================== Errands on the farm ============================== */

const yardPos = () => PX(DECOR.yard);
const parkHelper = () => { if (near(helperPos(), yardPos(), 130, 90)) moveHelperTo(PX(DECOR.park)); };

const guestOn = () => miniTask && (miniTask.type === 'hide' || miniTask.type === 'baby') && !(miniTask.type === 'baby' && miniTask.loaded);

// The dog that lost a toy, or the box with somebody small inside.
function drawGuest() {
  const t = miniTask, p = yardPos(), glow = t.t > HELP_AFTER && !t.busy;
  const jump = t.jumpT > 0 ? Math.sin((1 - t.jumpT / 0.45) * Math.PI) * 24 : 0;
  if (t.type === 'hide' ? t.found && !t.over : glow) drawGlow(p.x, p.y, 95, 0.9);
  drawShadow(p.x, p.y + 28, 34);
  if (t.type === 'baby') {
    const shake = Math.sin(game.time * 22) * Math.max(0, Math.sin(game.time * 2.4)) * 0.09;
    // Now and then the little one looks out of the box; on harder levels only its voice is heard.
    const peek = Save.data.diff < 4 ? clamp(Math.sin(game.time * 1.6) * 1.6, 0, 1) : 0;
    if (peek) drawPiece('baby:' + t.animal, p.x, p.y - 4 - peek * 34 - jump, 46);
    drawEmoji('📦', p.x, p.y - jump, 62, shake);
    const c = cloud({ x: p.x, y: p.y - 24 }, 104, 60); // it wants its mother
    drawEmoji('🎵', c.x - 24, c.y, 34, Math.sin(game.time * 5) * 0.15);
    ctx.fillStyle = '#ff5d8f'; heartPath(c.x + 24, c.y - 3, 17 + Math.sin(game.time * 5) * 2); ctx.fill();
    if (Save.data.box < 2 && !t.going && !t.busy) drawHand({ x: p.x, y: p.y });
    return;
  }
  drawEmoji(t.who || '🐶', p.x, p.y - Math.abs(Math.sin(game.time * (t.over ? 7 : 2.2))) * (t.over ? 14 : 4) - jump, 60);
  if (t.over) { drawPiece(t.toy, p.x + 40, p.y + 14, 34); return; }
  const c = cloud(p, t.found ? 74 : 104, 60);
  drawPiece(t.toy, c.x - (t.found ? 0 : 20), c.y, 38);
  if (!t.found) label('?', c.x + 26, c.y + 2, 40, '#ff8c1a');
  if (t.loaded && !t.going && Save.data.hide < 2) drawHand(p);
}

// Without words: the toy the dog dreams of hops from flag to flag. Is it here? Or here?
function drawDream() {
  const t = miniTask, k = (game.time * 1.1) % (t.flags.length + 2), i = Math.floor(k), f = smooth(clamp((k - i) * 1.5, 0, 1));
  if (i >= t.flags.length || Save.data.hide > 2) return;
  const at = (n) => { if (n < 0) return yardPos(); const q = PX(spotByFood(t.flags[n].food).def.pos); return { x: q.x + 14, y: q.y }; };
  const a = at(i - 1), b = at(i);
  ctx.save();
  ctx.globalAlpha = 0.55;
  const spr = emojiSprite(thing(t.toy).emoji, 34), box = spr.width / 2;
  ctx.drawImage(spr, lerp(a.x, b.x, f) - box / 2, lerp(a.y, b.y, f) - Math.sin(f * Math.PI) * 60 - box / 2, box, box);
  ctx.restore();
}

function drawFlag({ n, food }) {
  const p = PX(spotByFood(food).def.pos), t = miniTask, wob = (t.wob || {})[n] || 0;
  if (t.t > HELP_AFTER && n === t.v) drawGlow(p.x, p.y - 10, 110, 1);
  ctx.save();
  const low = p.y < 130 && Math.abs(p.x - worldW / 2) < 190 ? 44 : 0; // or the board hides it
  ctx.translate(p.x - 26, p.y + 24 + low);
  ctx.rotate(Math.sin(wob * 30) * wob * 0.3);
  ctx.fillStyle = '#7a4f24';
  rr(-3.5, -84, 7, 88, 3); ctx.fill();
  const sway = Math.sin(game.time * 3 + p.x) * 3;
  ctx.fillStyle = '#e63946';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(3, -84); ctx.lineTo(68, -80 + sway); ctx.lineTo(68, -34 + sway); ctx.lineTo(3, -36); ctx.closePath();
  ctx.stroke(); ctx.fill();
  label(n, 36, -56 + sway * 0.6, 38, '#fff');
  ctx.restore();
}

function hideSpotTap(spot) {
  const t = miniTask, flag = t.flags.find((f) => f.food === spot.def.food), p = PX(spot.def.pos);
  if (t.found || !flag) return;
  if (t.word) noteAnswer('letter', t.v, flag.n === t.v);
  else noteAnswer('math', `${t.text} = ${t.v}`, flag.n === t.v);
  const clip = t.word ? flag.n : flag.n + '!';
  if (flag.n !== t.v) {
    game.misses++;
    t.tries = (t.tries || 0) + 1;
    SFX.wrong();
    t.wob = { [flag.n]: 0.6 };
    Letters.say([clip, 'Ой, спробуй ще!']);
    return;
  }
  t.found = true;
  t.busy = true;
  SFX.right();
  Letters.say([clip]);
  drive(() => PX(spot.def.pos), () => {
    spotPop(spot);
    loadPiece(t.toy, p);
    t.loaded = true;
    t.busy = false;
    t.t = 0;
    if (t.word) Voice.say('Відвези до мами!', { queue: true, clips: ['Відвези малюка до мами!|Несемо гостинець!'] });
    else Voice.say('Відвези песикові!', { queue: true, clips: ['Відвези песикові...|Несемо гостинець!'] });
  });
}

function guestTap() {
  const t = miniTask, p = yardPos();
  if (t.over) return;
  t.jumpT = 0.45;
  if (t.type === 'baby') {
    if (t.going) return;
    SFX.animal(t.animal);
    takeBaby();
    return;
  }
  SFX.giggle();
  if (!t.found) { askTask(true); return; }
  if (t.going) return;
  t.going = true;
  drive(yardPos, () => {
    helper.cargo = [];
    t.busy = true;
    learnt('hide');
    fly(t.toy, cargoPos(), { x: p.x + 40, y: p.y + 14 }, 0, () => {
      t.over = true;
      SFX.deliver();
      spawnHearts(p.x, p.y - 30, 8);
      endErrand(t.done, !t.tries);
    });
  });
}

function takeBaby() {
  const t = miniTask;
  learnt('box');
  t.going = true;
  drive(yardPos, () => {
    t.loaded = true;
    loadPiece('baby:' + t.animal, yardPos());
    SFX.animal(t.animal);
  });
}

function babyAnimalTap(an) {
  const t = miniTask, p = PX(an.def.pos);
  if (t.busy) return;
  if (an.def.key !== t.animal) {
    game.misses++;
    t.tries = (t.tries || 0) + 1;
    SFX.wrong();
    Voice.say(an.def.soundLine, { force: true, clips: [an.def.soundLine, 'Ой, спробуй ще!'] });
    return;
  }
  t.busy = true;
  if (!t.going) takeBaby();
  Letters.say([an.def.soundLine]);
  drive(() => PX(an.def.pos), () => {
    helper.cargo = [];
    fly('baby:' + t.animal, cargoPos(), { x: p.x + 40, y: p.y + 16 }, 0, () => {
      an.fedT = 1.4;
      an.jumpT = 0.45;
      spawnHearts(p.x + 20, p.y - 20, 12);
      SFX.deliver();
      endErrand('Тваринка радіє!', !t.tries);
    });
  }, 92, 80);
}

// The bubble shows the first of the two recordings, with the Ukrainian apostrophe.
const shown = (clip) => clip.split('|')[0].replace(/'/g, 'ʼ');

// Three buds: every tap is one drop from the vehicle, enough drops and the flower opens.
const potPos = (i) => PX(DECOR.pots[i]);

function potTap(i) {
  const t = miniTask, pot = t.pots[i];
  if (t.hand) { t.hand = false; learnt('pot'); }
  if ((pot.asked || 0) >= pot.n) { SFX.giggle(); return; }
  pot.asked = (pot.asked || 0) + 1;
  t.t = 0;
  SFX.tap();
  drive(() => { const p = potPos(i); return { x: p.x + (helper.fx * worldW < p.x ? -74 : 74), y: p.y + 52 }; }, () => {
    const p = potPos(i);
    helper.dir = p.x > helperPos().x ? 1 : -1;
    fly('drop', cargoPos(), { x: p.x, y: p.y }, 0, () => {
      pot.got = (pot.got || 0) + 1;
      SFX.splash();
      spawnFloat(String(pot.got), p.x, p.y - 112, 56);
      Letters.say([pot.got + '!']);
      if (pot.got < pot.n) return;
      SFX.right();
      spawnHearts(p.x, p.y - 20, 6);
      if (t.pots.every((q) => q.got === q.n)) { t.busy = true; after(0.8, () => { if (miniTask === t) endErrand(t.done, true); }); }
    });
  }, 40, 30);
}

function drawPots() {
  const t = miniTask;
  t.pots.forEach((pot, i) => {
    const p = potPos(i), got = pot.got || 0, open = got >= pot.n;
    if (!open && t.t > HELP_AFTER) drawGlow(p.x, p.y, 80, 0.9);
    drawShadow(p.x, p.y + 30, 30);
    ctx.strokeStyle = '#3f8f2f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const h = 12 + 26 * (got / pot.n);
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 10); ctx.lineTo(p.x, p.y + 6 - h); ctx.stroke();
    if (open) drawEmoji('🌺', p.x, p.y - h - 4 - Math.abs(Math.sin(game.time * 3 + i)) * 4, 52);
    else { ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2 - h, 8, 12, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#c8643c';
    ctx.beginPath(); ctx.moveTo(p.x - 27, p.y + 4); ctx.lineTo(p.x + 27, p.y + 4); ctx.lineTo(p.x + 19, p.y + 34); ctx.lineTo(p.x - 19, p.y + 34); ctx.closePath(); ctx.fill();
    if (open) return;
    const w = pot.text.length > 1 ? 104 : 68;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#59b8e8'; ctx.lineWidth = 3.5;
    rr(p.x - w / 2, p.y - 82, w, 36, 14); ctx.fill(); ctx.stroke();
    label(pot.text, p.x - 13, p.y - 63, 26);
    drawEmoji('💧', p.x + w / 2 - 18, p.y - 64, 22);
  });
  if (t.hand) drawHand(potPos(0));
}

// The errand on the farm is done: a heart, a few words, on we go.
function endErrand(clip, clean) {
  const t = miniTask;
  Letters.say([clip]);
  bubble(shown(clip));
  giveHeart(clean);
  after(3.4, () => { if (miniTask === t) miniTask = null; nextStep(); });
}

/* ============================== The way to the village ============================== */

const roadPos = () => PX(DECOR.road);

// The hand that shows a new kind of tap, only until the child has learnt it.
const learnt = (what) => { Save.data[what] = Math.min(8, Save.data[what] + 1); Save.store(); };
function drawHand(p) {
  const k = Math.abs(Math.sin(game.time * 3.2));
  drawEmoji('👆', p.x + 14, p.y + 40 + k * 16, 62);
}

function drawRoadSign() {
  const p = roadPos(), go = helper.cargo.length > 0, full = request.items.every((i) => i.got === i.n);
  if (request.hintLevel && full) drawGlow(p.x, p.y, 110, 1);
  drawShadow(p.x, p.y + 42, 26);
  ctx.save();
  ctx.translate(p.x, p.y + 42);
  const k = go ? 1 + Math.sin(game.time * 5) * 0.05 : 1;
  ctx.scale(k, k);
  ctx.fillStyle = '#7a4f24';
  rr(-5, -54, 10, 56, 4); ctx.fill();
  ctx.fillStyle = go ? '#2f9e44' : '#8fae95';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-50, -94); ctx.lineTo(28, -94); ctx.lineTo(58, -68); ctx.lineTo(28, -42); ctx.lineTo(-50, -42); ctx.closePath();
  ctx.stroke(); ctx.fill();
  drawEmoji(request.order.kind === 'market' ? '🛒' : '🏡', -20, -68, 38);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -68); ctx.lineTo(38, -68); ctx.moveTo(28, -79); ctx.lineTo(39, -68); ctx.lineTo(28, -57); ctx.stroke();
  ctx.restore();
}

function roadTap() {
  touchRequest();
  SFX.tap();
  if (!helper.cargo.length && !request.queue.length) sayOrder({ force: true });
  else if (!request.queue.includes('deliver')) request.queue.push('deliver');
}

// A round curtain closes, `fn` changes the scene, the curtain opens.
const WIPE = 0.45;
function wipe(fn) { if (!game.wipe) game.wipe = { t: 0, fn }; }

function updateWipe(dt) {
  const w = game.wipe;
  if (!w) return;
  w.t += dt;
  if (w.fn && w.t >= WIPE) { const fn = w.fn; w.fn = null; fn(); }
  if (w.t >= WIPE * 2) game.wipe = null;
}

function drawWipe() {
  if (!game.wipe) return;
  const k = Math.abs(1 - game.wipe.t / WIPE), r = Math.hypot(worldW, worldH) / 2 * clamp(k, 0, 1);
  ctx.fillStyle = '#2f9e44';
  ctx.beginPath();
  ctx.rect(0, 0, worldW, worldH);
  ctx.arc(worldW / 2, worldH / 2, r, 0, TAU, true);
  ctx.fill();
}

/* ============================== The village ============================== */

// { e: the errand, i: which stop, t: seconds without a good answer, busy, houses, sacks }
let village = null;

const HOUSES = {
  land: { 3: [[0.2, 0.56], [0.5, 0.56], [0.8, 0.56]], 4: [[0.13, 0.56], [0.38, 0.56], [0.63, 0.56], [0.87, 0.56]] },
  port: { 3: [[0.26, 0.37], [0.74, 0.37], [0.26, 0.68]], 4: [[0.26, 0.37], [0.74, 0.37], [0.26, 0.68], [0.74, 0.68]] },
};
const WALLS = ['#ffd6a5', '#bde0fe', '#fdffb6', '#ffc8dd'], ROOFS = ['#d64545', '#3a7ca5', '#e07a1f', '#8e4a9e'];
const NEIGHBOURS = ['🐻', '🦊', '🐼', '🐸'];

// The middle of the doorstep.
function housePos(h) {
  const list = HOUSES[isPortrait() ? 'port' : 'land'][village.houses.length], [x, y] = list[h.i];
  return { x: x * worldW, y: y * worldH };
}
const ROAD_GAP = 74; // from the doorstep to the vehicle on the road
const stallPos = () => (isPortrait() ? { x: worldW * 0.5, y: worldH * 0.42 } : { x: worldW * 0.3, y: worldH * 0.56 });
const sackPos = (s) => (isPortrait() ? { x: worldW * (0.2 + 0.3 * s.i), y: worldH * 0.69 } : { x: worldW * (0.62 + 0.14 * s.i), y: worldH * 0.45 });
const villageStop = () => (village.e.kind === 'market' ? { x: stallPos().x, y: stallPos().y + ROAD_GAP }
  : { x: worldW / 2, y: (isPortrait() ? 0.37 : 0.56) * worldH + ROAD_GAP });

function goToVillage(e) {
  learnt('road');
  request = null;
  SFX.honk(helper.kind.horn);
  Voice.say('Їдемо!', { force: true, clips: ['Машину завантажено! Їдемо!'] });
  wipe(() => startRide(() => enterVillage(e)));
}

function enterVillage(e) {
  game.place = 'village';
  village = {
    e, i: 0, t: 0, asked: 0, busy: true, tries: 0, noted: false,
    houses: e.houses.map((h, i) => ({ ...h, i, wobT: 0, jumpT: 0, peek: 0, got: [] })),
    trays: null, sacks: null,
  };
  if (e.kind === 'market') village.sacks = shuffle([e.v, ...e.wrong]).map((n, i) => ({ n, i, wobT: 0 }));
  const p = villageStop();
  helper.fx = 0;
  helper.fy = p.y / worldH;
  helper.dir = 1;
  helper.target = null;
  drive(villageStop, () => (e.kind === 'market' ? unload() : askStop()), 12, 12);
}

const stopNow = () => village.e.stops[village.i];

function askStop(again) {
  const v = village, { e } = v, s = stopNow();
  v.busy = false;
  if (!again) { v.t = 0; v.asked = 0; v.noted = false; }
  if (e.kind === 'market') Voice.say(`${e.sum} = ?`, { force: true, clips: ['Скільки всього на прилавку?', ...e.ask] });
  else if (e.kind === 'number') Voice.say(`${s.text} = ?`, { force: true, clips: s.ask });
  else if (e.kind === 'taxi') Voice.say('Де мій дім?', { force: true, clips: [FarmPlan.wordKey(s.word)].filter(Boolean) });
  else if (e.kind === 'letter') Voice.say('Яка перша літера?', { force: true, clips: [FarmPlan.wordKey(s.word), 'Яка перша літера?'].filter(Boolean) });
  else {
    // While the faces are in the windows the name is read aloud, later the child reads it alone.
    const word = FarmPlan.WORDS.find((w) => w[0] === s.want), clip = FarmPlan.wordKey(word);
    if (v.houses[0].open) Voice.say(`Вези сюди: ${s.text}!`, { force: true, clips: [clip].filter(Boolean) });
    else Voice.say('Прочитай, кому це!', { force: true, clips: ['Прочитай, кому це!|Прочитай слово!'] });
  }
}

const labelClips = (l) => {
  const word = FarmPlan.WORDS.find((w) => w[0] === l);
  return (word ? [FarmPlan.wordKey(word)] : /\d/.test(l) ? [l + '!'] : [l]).filter(Boolean);
};

function villageMiss(o, clips) {
  game.misses++;
  village.tries++;
  SFX.wrong();
  o.wobT = 0.6;
  o.peek = 1.4;
  Letters.say([...clips, 'Ой, спробуй ще!']);
}

function noteVillage(kind, id, ok) {
  if (window.Stats && !village.noted && !(ok && village.t > HELP_AFTER)) Stats.answer(kind, id, ok);
  village.noted = !ok;
}

function houseTap(h) {
  const v = village, s = stopNow(), ok = h.label === s.want;
  if (v.e.kind === 'number') noteVillage('math', `${s.text} = ${s.want}`, ok);
  if (v.e.kind === 'letter') noteVillage('letter', s.want, ok);
  if (v.e.kind === 'name' && !v.houses[0].open) noteVillage('word', s.want, ok); // the names are read without the faces
  if (!ok) { villageMiss(h, labelClips(h.label)); return; }
  v.busy = true;
  SFX.right();
  Letters.say(labelClips(h.label));
  drive(() => { const p = housePos(h); return { x: p.x, y: p.y + ROAD_GAP }; }, () => {
    const door = housePos(h), keys = s.items.flatMap((i) => Array(i.n).fill(i.food));
    keys.forEach((key, i) => {
      helper.cargo.splice(helper.cargo.lastIndexOf(key), 1);
      fly(key, cargoPos(), { x: door.x, y: door.y - 34 }, i * 0.16, () => {
        SFX.countDing(i + 1);
        if (i < keys.length - 1) return;
        h.got = keys.filter((k) => !k.startsWith('who:'));
        if (h.got.length && v.e.kind === 'name') { Save.data.gifts[h.label] = h.got[0]; Save.store(); }
        h.who = h.who || (s.word ? s.word[1] : NEIGHBOURS[h.i]);
        h.home = true;
        h.jumpT = 0.9;
        SFX.deliver();
        spawnHearts(door.x, door.y - 70, 10);
        spawnSparkles(door.x, door.y - 60, 14);
        v.i++;
        if (v.i < v.e.stops.length) after(1.1, askStop);
        else endVillage();
      });
    });
  }, 14, 12);
}

/* ---- the market ---- */

// Every kind goes to its own tray; the child counts them all together.
const trayPos = (k) => { const p = stallPos(), n = village.e.items.length; return { x: p.x + (k - (n - 1) / 2) * (n > 2 ? 88 : 112), y: p.y - 42 }; };
function inTray(k, i, n) {
  const p = trayPos(k), row = Math.floor(i / 2), last = n % 2 && i === n - 1;
  return { x: p.x + (last ? 0 : i % 2 ? 17 : -17), y: p.y - row * 27 };
}

function unload() {
  const v = village, all = v.e.items.flatMap((it, k) => Array.from({ length: it.n }, (_, i) => ({ k, i, food: it.food, n: it.n })));
  v.trays = v.e.items.map(() => 0);
  helper.cargo = [];
  all.forEach((a, j) => fly(a.food, cargoPos(), inTray(a.k, a.i, a.n), j * 0.2, () => {
    v.trays[a.k]++;
    SFX.pop();
    if (j === all.length - 1) after(0.5, askStop);
  }));
}

function sackTap(s) {
  const v = village, ok = s.n === v.e.v;
  noteVillage('math', `${v.e.sum} = ${v.e.v}`, ok);
  if (!ok) { villageMiss(s, [s.n + '!']); return; }
  v.busy = true;
  v.paid = true;
  SFX.right();
  Letters.say([s.n + '!']);
  bubble(`${v.e.sum} = ${v.e.v}`);
  const from = sackPos(s);
  for (let i = 0; i < +s.n; i++) {
    fly('coin', from, cargoPos(), 0.15 + i * 0.16, () => {
      helper.cargo.push('coin');
      SFX.countDing(i + 1);
      if (i === +s.n - 1) after(0.8, openShop);
    });
  }
}

function endVillage() {
  const v = village;
  v.over = true;
  keepRound(null, !v.tries);
  burstConfetti();
  after(0.7, () => { Letters.say([v.e.done]); bubble(shown(v.e.done)); });
  if (v.e.kind !== 'market') after(1.6, growVillage);
  after(v.e.kind === 'market' ? 4.4 : 5.4, () => wipe(() => {
    game.place = 'farm';
    village = null;
    confetti.length = 0;
    helper.cargo = [];
    trips = [];
    const p = PX(DECOR.park);
    helper.fx = p.x / worldW;
    helper.fy = p.y / worldH;
    after(0.5, () => giveHeart(!v.tries));
    if (v.bought) after(0.9, () => showUpgrade(v.bought));
    after(v.bought ? 3 : 1.8, nextStep);
  }));
}

function villageTap(x, y) {
  const v = village;
  if (!v.busy && v.shop) {
    const s = nearest(v.shop, sackPos, x, y, 80);
    if (s) buy(s);
    return;
  }
  if (!v.busy && v.sacks) {
    const s = nearest(v.sacks, sackPos, x, y, 74);
    if (s) { sackTap(s); return; }
  }
  const h = v.houses.find((q) => { const p = housePos(q); return Math.abs(x - p.x) < 94 && y > p.y - 190 && y < p.y + 26; });
  if (h && !v.busy && !h.home) { houseTap(h); return; }
  if (h && h.home) { h.jumpT = 0.45; SFX.giggle(); return; }
  if (onVehicle(x, y)) { honk(); return; }
  spawnSparkles(x, y, 6);
  SFX.tap();
}

function updateVillage(dt) {
  const v = village;
  [...v.houses, ...(v.sacks || [])].forEach((o) => {
    o.wobT = Math.max(0, o.wobT - dt);
    o.jumpT = Math.max(0, (o.jumpT || 0) - dt);
    o.peek = Math.max(0, (o.peek || 0) - dt);
  });
  if (v.busy) return;
  v.t += dt;
  if (v.t > 11 + v.asked * 14 && v.asked < 3) { v.asked++; if (!Letters.busy) askStop(true); }
}

/* ---- drawing ---- */

function drawVillage() {
  const port = isPortrait(), v = village, sky = worldH * (port ? 0.16 : 0.3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, worldW, worldH);
  ctx.fillStyle = '#a9e1fb';
  ctx.fillRect(0, 0, worldW, sky);
  ctx.fillStyle = season.grass[1];
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(worldW * (0.05 + i * 0.32), sky + 14, worldW * 0.24, 46 + (i % 2) * 22, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = season.grass[0];
  ctx.fillRect(0, sky + 14, worldW, 50);
  drawClouds();
  drawSun();
  ctx.fillStyle = season.tuft;
  for (const t of tufts) if (t.fy * worldH > sky + 60) { ctx.beginPath(); ctx.arc(t.fx * worldW, t.fy * worldH, 3, 0, TAU); ctx.fill(); }

  const rows = v.sacks ? [stallPos().y] : [...new Set(v.houses.map((h) => housePos(h).y))];
  ctx.fillStyle = '#b9b4a7';
  if (rows.length > 1) ctx.fillRect(worldW / 2 - 36, rows[0] + ROAD_GAP, 72, rows[1] - rows[0]);
  rows.forEach((y) => ctx.fillRect(0, y + ROAD_GAP - 18, worldW, 66));
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 22]);
  rows.forEach((y) => { ctx.beginPath(); ctx.moveTo(0, y + ROAD_GAP + 15); ctx.lineTo(worldW, y + ROAD_GAP + 15); ctx.stroke(); });
  ctx.setLineDash([]);
  drawVillageExtras(rows, sky);
  if (port && v.houses.length === 3) { drawEmoji('🌳', worldW * 0.68, worldH * 0.61, 100); drawEmoji('🌳', worldW * 0.86, worldH * 0.64, 76); }

  drawWeather();
  v.houses.forEach(drawHouse);
  if (v.sacks) { drawStall(); if (v.shop) v.shop.forEach(drawShopItem); else if (!v.busy || v.paid) v.sacks.forEach(drawSack); }
  drawHelper();
  drawFlights();
  drawHops();
  drawParticles();
  if (!v.over && !v.shop && (!v.busy || v.e.stops.length)) drawVillageCard();
}

function fitLabel(text, x, y, size, width, color) {
  ctx.font = `900 ${size}px ui-rounded, system-ui`;
  const w = ctx.measureText(text).width;
  label(text, x, y, w > width ? size * width / w : size, color);
}

function drawHouse(h) {
  const p = housePos(h), v = village, want = !v.busy && v.t > HELP_AFTER && h.label === stopNow().want;
  if (want) drawGlow(p.x, p.y - 80, 170, 1);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(h.wobT * 30) * h.wobT * 0.08);
  drawShadow(0, 0, 100);
  ctx.fillStyle = WALLS[h.i];
  rr(-82, -112, 164, 112, 8); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(38, -178, 20, 40);
  ctx.fillStyle = ROOFS[h.i];
  ctx.beginPath(); ctx.moveTo(-98, -108); ctx.lineTo(-52, -166); ctx.lineTo(52, -166); ctx.lineTo(98, -108); ctx.closePath(); ctx.fill();
  // The sign with the word, the letter or the number.
  ctx.fillStyle = '#fff'; ctx.strokeStyle = want ? '#ff8c1a' : '#8a5a2b'; ctx.lineWidth = 5;
  rr(-74, -150, 148, 54, 10); ctx.fill(); ctx.stroke();
  fitLabel(h.label, 0, -121, 46, 134);
  // Door, open when somebody is at home to us.
  const open = h.home || h.peek > 0;
  ctx.fillStyle = open ? '#5e3413' : '#a3552b';
  rr(-66, -80, 54, 80, 6); ctx.fill();
  if (!open) { ctx.fillStyle = '#ffd000'; ctx.beginPath(); ctx.arc(-22, -38, 4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#dff4ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6;
  rr(8, -80, 58, 52, 6); ctx.fill(); ctx.stroke();
  if (h.who && (h.open || (h.peek > 0 && !h.home)) && !h.home) drawEmoji(h.who, 37, -52, 42);
  else if (!h.home) {
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.moveTo(11, -77); ctx.lineTo(35, -77); ctx.quadraticCurveTo(28, -48, 11, -40); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(63, -77); ctx.lineTo(39, -77); ctx.quadraticCurveTo(46, -48, 63, -40); ctx.closePath(); ctx.fill();
  }
  if (Save.data.vil > 0) { // flowers under the window
    ctx.fillStyle = '#8a5a2b'; rr(6, -27, 62, 11, 4); ctx.fill();
    ['#ff5d8f', '#ffd000', '#c77dff', '#ff8c1a'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(15 + i * 15, -30, 6, 0, TAU); ctx.fill(); });
  }
  const gift = Save.data.gifts[h.label];
  if (gift && !h.home) drawPiece(gift, 66, -4, 28); // what was brought here last time
  if (h.home) {
    const hop = Math.abs(Math.sin(h.jumpT * 7)) * 20;
    drawEmoji(h.who, -39, -26 - hop, 58);
    const n = Math.min(h.got.length, 8);
    for (let i = 0; i < n; i++) drawPiece(h.got[i], 4 + (i % 4) * 22, -6 - Math.floor(i / 4) * 22, 26);
  }
  ctx.restore();
}

function drawStall() {
  const p = stallPos(), v = village, n = v.e.items.length, help = v.t > HELP_AFTER || v.tries > 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawShadow(0, 2, 160);
  ctx.fillStyle = '#7a4f24';
  ctx.fillRect(-150, -190, 12, 190); ctx.fillRect(138, -190, 12, 190);
  drawEmoji('🐻', 0, -112 - (v.paid ? Math.abs(Math.sin(game.time * 7)) * 14 : 0), 64);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#e63946';
    const x = -160 + i * 40;
    ctx.beginPath(); ctx.moveTo(x, -206); ctx.lineTo(x + 40, -206); ctx.lineTo(x + 40, -168); ctx.arc(x + 20, -168, 20, 0, Math.PI); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#c08038';
  rr(-160, -26, 320, 30, 6); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  rr(-150, 4, 300, 26, 6); ctx.fill();
  label('БАЗАР', 0, 18, 24, '#fff3d6');
  ctx.restore();
  if (!v.trays) return;
  let c = 0;
  for (let k = 0; k < n; k++) {
    const it = v.e.items[k];
    for (let i = 0; i < it.n; i++) {
      c++;
      if (i >= v.trays[k]) continue;
      const q = inTray(k, i, it.n);
      drawPiece(it.food, q.x, q.y, 32);
      if (help && !v.busy) drawOutlinedText(String(c), q.x, q.y, 20, '#2b2d42');
    }
  }
}

function drawSack(s) {
  const p = sackPos(s), v = village, want = !v.busy && v.t > HELP_AFTER && s.n === v.e.v;
  if (want) drawGlow(p.x, p.y, 110, 1);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(s.wobT * 30) * s.wobT * 0.3);
  if (v.paid && s.n !== v.e.v) ctx.globalAlpha = 0.35;
  drawShadow(0, 46, 48);
  ctx.fillStyle = '#c98f4e';
  ctx.beginPath(); ctx.moveTo(-16, -34); ctx.bezierCurveTo(-74, 0, -62, 50, -34, 50); ctx.lineTo(34, 50); ctx.bezierCurveTo(62, 50, 74, 0, 16, -34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-26, -56); ctx.quadraticCurveTo(0, -44, 26, -56); ctx.lineTo(14, -34); ctx.lineTo(-14, -34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-15, -34); ctx.lineTo(15, -34); ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(0, 10, 29, 0, TAU); ctx.fill();
  label(s.n, 0, 12, 42);
  ctx.restore();
}

function drawVillageCard() {
  const { e } = village, s = stopNow(), cells = [];
  if (e.kind === 'market') cells.push({ s: `${e.sum} = ?` });
  else if (s) {
    if (e.kind === 'taxi') cells.push({ key: s.items[0].food, w: 56 }, { s: '➜', w: 50 }, { e: '🏠', w: 56 });
    else if (e.kind === 'letter') {
      cells.push({ e: s.word[1], w: 56 });
      [...s.word[0]].forEach((c, i) => cells.push({ s: i ? c : '', slot: true, now: !i, w: 46 }));
    } else {
      cells.push({ key: s.items[0].food, w: 52 });
      if (s.items.length > 1) s.items.slice(1).forEach((i) => cells.push({ key: i.food, w: 46 }));
      cells.push({ s: '➜', w: 50 }, { s: s.text });
    }
  }
  if (cells.length) paintCard(cells);
}

// On the farm: what to load, e.g. '2 🥕 1 🥔' or '3 + 2 🌷'.
function drawErrandCard() {
  const { order, items } = request, cells = [];
  cells.push({ e: order.kind === 'market' ? '🛒' : '🏡', w: 52 });
  if (order.text) cells.push({ s: order.text }, { key: items[0].food, w: 52 });
  else if (order.kind === 'taxi') items.forEach((i) => cells.push({ key: i.food, w: 56 }));
  else items.forEach((i, k) => cells.push({ s: '', w: k ? 26 : 8 }, { s: String(i.n), w: 32 }, { key: i.food, w: 50 }));
  paintCard(cells);
  if (request.hintLevel < 2 || !order.text) return;
  // Too hard? The pieces themselves come up under the sum: count them.
  const n = items[0].n, terms = order.text.split(' − ').map(Number), all = terms.length > 1 ? terms[0] : n;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(worldW / 2 - all * 13 - 12, 88, all * 26 + 24, 36, 16); ctx.fill();
  for (let k = 0; k < all; k++) {
    const x = worldW / 2 + (k - (all - 1) / 2) * 26;
    drawPiece(items[0].food, x, 106, 23);
    if (k >= n) { ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 9, 115); ctx.lineTo(x + 9, 97); ctx.stroke(); }
  }
}

/* ============================== What changes with every good deed ============================== */

/* ---- the village: one thing more after every delivery ---- */

const VILLAGE_GROWS = 6;

function growVillage() {
  if (Save.data.vil >= VILLAGE_GROWS) return;
  Save.data.vil++;
  Save.store();
  village.fresh = 0.001;
  SFX.right();
  for (let i = 1; i < 6; i++) spawnSparkles(worldW * i / 6, worldH * (0.2 + (i % 2) * 0.12), 10);
  Voice.say('Дивись, село стало гарнішим!', { queue: true });
}

// 1 flowers under the windows (in drawHouse), 2 lamps, 3 paths, 4 flags, 5 a balloon, 6 a rainbow
function drawVillageExtras(rows, sky) {
  const n = Save.data.vil, v = village;
  if (n > 5) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.rect(0, 0, worldW, sky); ctx.clip();
    ['#ff5d5d', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(worldW * 0.72, sky + 60, 190 - i * 9, Math.PI, 0); ctx.stroke();
    });
    ctx.restore();
  }
  if (n > 4) {
    const x = worldW * 0.17 + Math.sin(game.time * 0.3) * 20, y = sky * 0.62 + Math.sin(game.time * 0.8) * 5;
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 18); ctx.lineTo(x - 7, y + 40); ctx.moveTo(x + 14, y + 18); ctx.lineTo(x + 7, y + 40); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd000'; ctx.beginPath(); ctx.ellipse(x, y, 10, 26, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a2b'; rr(x - 9, y + 38, 18, 13, 3); ctx.fill();
  }
  if (n > 2 && !v.sacks) v.houses.forEach((h) => {
    const p = housePos(h);
    ctx.fillStyle = '#e8d3a2';
    ctx.beginPath(); ctx.moveTo(p.x - 66, p.y); ctx.lineTo(p.x - 12, p.y); ctx.lineTo(p.x - 2, p.y + ROAD_GAP - 18); ctx.lineTo(p.x - 76, p.y + ROAD_GAP - 18); ctx.closePath(); ctx.fill();
  });
  if (n > 3) {
    const y = sky + 6, colors = ['#ff5d8f', '#ffd000', '#4cc9f0', '#80ed99'];
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    const at = (x) => y + Math.sin((x / worldW) * Math.PI) * 22;
    ctx.beginPath(); for (let x = 0; x <= worldW; x += 20) ctx.lineTo(x, at(x)); ctx.stroke();
    for (let x = 20, i = 0; x < worldW; x += 44, i++) { ctx.fillStyle = colors[i % 4]; ctx.beginPath(); ctx.moveTo(x - 12, at(x)); ctx.lineTo(x + 12, at(x)); ctx.lineTo(x, at(x) + 24); ctx.closePath(); ctx.fill(); }
  }
  if (n > 1) rows.forEach((y) => [0.02, 0.5, 0.98].forEach((fx) => {
    if (rows.length > 1 && fx === 0.5) return; // the crossing is there
    const x = clamp(fx * worldW, 14, worldW - 14), top = y + ROAD_GAP - 100;
    if (v.houses.some((h) => Math.abs(housePos(h).x - x) < 90)) return;
    ctx.fillStyle = '#4a4e69'; rr(x - 3.5, top, 7, 84, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 120, 0.4)'; ctx.beginPath(); ctx.arc(x, top - 6, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x, top - 6, 11, 0, TAU); ctx.fill();
  }));
}

/* ---- the farm: something new for the money from the market ---- */

const UPGRADES = { fence: '🌈', pond: '🦆', barn: '🚩', coop: '🐣', yard: '🌼', mill: '', lights: '💡', balloon: '🎈' };
const has = (key) => Save.data.up.includes(key);
const upgradePos = (key) => ({
  fence: { x: worldW * 0.3, y: 22 }, lights: { x: worldW * 0.7, y: 40 }, pond: PX(DECOR.pond), barn: PX(DECOR.barn), coop: PX(DECOR.coop),
  yard: PX(DECOR.helperHome), mill: PX(DECOR.mill), balloon: { x: PX(DECOR.barn).x + 34, y: PX(DECOR.barn).y - 74 },
}[key]);

function openShop() {
  const v = village, left = Object.keys(UPGRADES).filter((k) => !has(k));
  if (!left.length) { endVillage(); return; }
  v.shop = shuffle(left).slice(0, 3).map((key, i) => ({ key, i, wobT: 0 }));
  v.busy = false;
  v.t = 0;
  v.asked = 9; // a present is not a question
  Voice.say('Обери прикрасу для ферми!', { force: true, clips: ['Обери прикрасу для ферми!|Подарунок!'] });
}

function buy(s) {
  const v = village, from = sackPos(s);
  v.busy = true;
  v.shop = [s];
  v.bought = s.key;
  Save.data.up.push(s.key);
  Save.store();
  helper.cargo = [];
  SFX.fanfare();
  spawnSparkles(from.x, from.y, 18);
  endVillage();
}

function showUpgrade(key) {
  const p = upgradePos(key);
  for (let i = -1; i < 2; i++) spawnSparkles(p.x + i * 40, p.y, 12);
  SFX.right();
  Letters.say(['Супер!']);
}

function drawShopItem(s) {
  const p = sackPos(s), k = 1 + Math.sin(game.time * 4 + s.i) * 0.04;
  drawGlow(p.x, p.y, 92, 0.8);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(k, k);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5;
  rr(-54, -54, 108, 108, 24); ctx.fill(); ctx.stroke();
  if (s.key === 'mill') drawMill(0, 26, 0.72); else drawEmoji(UPGRADES[s.key], 0, 2, 68);
  ctx.restore();
}

function drawMill(x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = '#f3e3c8';
  ctx.beginPath(); ctx.moveTo(-24, 26); ctx.lineTo(-15, -40); ctx.lineTo(15, -40); ctx.lineTo(24, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a83232'; ctx.beginPath(); ctx.moveTo(-20, -38); ctx.lineTo(0, -60); ctx.lineTo(20, -38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2b'; rr(-8, 4, 16, 22, 4); ctx.fill();
  ctx.translate(0, -36);
  ctx.rotate(game.time * 0.9);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = i % 2 ? '#4cc9f0' : '#fff'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2;
    rr(-2, 5, 12, 34, 3); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// What is drawn over the buildings and the pond of the farm.
function drawUpgrades() {
  if (has('pond')) {
    const p = PX(DECOR.pond);
    for (const [x, y] of [[-58, 8], [50, 20]]) {
      ctx.fillStyle = '#3f9d4c'; ctx.beginPath(); ctx.ellipse(p.x + x, p.y + y, 17, 9, 0, 0.3, TAU - 0.2); ctx.lineTo(p.x + x, p.y + y); ctx.fill();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(p.x + x, p.y + y - 4, 6, 0, TAU); ctx.fill();
    }
    [0, 1].forEach((i) => drawEmoji('🐥', p.x + 34 + i * 22 + Math.sin(game.time * 0.8) * 6, p.y - 10 + i * 8 + Math.sin(game.time * 2 + i) * 2, 24));
  }
  if (has('barn')) {
    const p = PX(DECOR.barn), w = Math.sin(game.time * 3) * 4;
    ctx.fillStyle = '#7a4f24'; ctx.fillRect(p.x - 2, p.y - 100, 5, 42);
    ctx.fillStyle = '#1e88e5'; ctx.beginPath(); ctx.moveTo(p.x + 3, p.y - 100); ctx.lineTo(p.x + 40, p.y - 97 + w); ctx.lineTo(p.x + 40, p.y - 85 + w); ctx.lineTo(p.x + 3, p.y - 87); ctx.fill();
    ctx.fillStyle = '#ffd000'; ctx.beginPath(); ctx.moveTo(p.x + 3, p.y - 87); ctx.lineTo(p.x + 40, p.y - 85 + w); ctx.lineTo(p.x + 40, p.y - 73 + w); ctx.lineTo(p.x + 3, p.y - 74); ctx.fill();
    ctx.fillStyle = '#ffe066'; for (const x of [-40, 24]) { rr(p.x + x, p.y - 14, 16, 16, 4); ctx.fill(); }
  }
  if (has('coop')) {
    const p = PX(DECOR.coop);
    ctx.fillStyle = '#fff';
    for (const [x, y] of [[-28, -4], [28, -4], [-26, 20], [27, 20]]) { ctx.beginPath(); ctx.arc(p.x + x, p.y + y, 5, 0, TAU); ctx.fill(); }
    drawEmoji('🐣', p.x, p.y + 20, 24);
  }
  if (has('mill')) { const p = PX(DECOR.mill); drawShadow(p.x, p.y + 26, 34); drawMill(p.x, p.y, 1); }
  if (has('balloon')) {
    const p = PX(DECOR.barn), x = p.x + 46 + Math.sin(game.time * 1.2) * 4;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x + 50, p.y - 22); ctx.lineTo(x, p.y - 58); ctx.stroke();
    drawEmoji('🎈', x, p.y - 66, 38);
  }
  if (has('lights')) {
    for (let x = 40, i = 0; x < worldW; x += 52, i++) {
      ctx.fillStyle = ['#ff5d5d', '#ffe066', '#4dabf7', '#69db7c'][i % 4];
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(game.time * 3 + i * 1.7);
      ctx.beginPath(); ctx.arc(x, 38, 6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/* ============================== The next right tap (hints for tests) ============================== */

function wantedPoint() {
  if (game.wipe || game.state !== 'playing' || feedAnim) return null;
  if (ride) { const e = blocked(); return e && { x: clamp(eventX(e), 0, worldW), y: groundY() }; }
  if (village) {
    if (village.busy) return null;
    if (village.shop) return sackPos(village.shop[0]);
    if (village.sacks) return sackPos(village.sacks.find((s) => s.n === village.e.v));
    const p = housePos(village.houses.find((h) => h.label === stopNow().want));
    return { x: p.x, y: p.y - 60 };
  }
  if (request) {
    if (request.queue.length) return null;
    const i = request.items.find((q) => q.got < q.n);
    return i ? PX(spotByFood(i.food).def.pos) : goalPos();
  }
  if (!miniTask || miniTask.busy || trips.length) return null;
  const w = taskWant();
  if (w.sign) return signPos(miniTask.signs.find((s) => s.ch === w.sign && !s.taken));
  if (w.guest) return yardPos();
  if (w.pot !== undefined) return w.pot < 0 ? null : potPos(w.pot);
  return PX((w.animal ? animalByKey(w.animal) : spotByFood(w.food)).def.pos);
}
