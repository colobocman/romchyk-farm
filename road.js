/* The road from the farm to the village in «Весела Ферма»: a short ride from the side with
 * something to do on the way. A tap anywhere is a jump; a tap on what stands in the way moves it.
 * Nothing can go wrong: whatever is not touched clears the road by itself after a while.
 * Loaded before the main script of index.html, like errands.js. */
'use strict';

/* What waits on the way, two things a trip, in turn.
 * block   somebody (or a log) stands on the road: tap it
 * puddle  drive through with a splash, or jump over
 * stars   five stars over the road
 * bridge  a river without a bridge: every tap lays a plank */
const RIDES = [['stars', 'block'], ['bridge', 'puddle'], ['block', 'stars'], ['puddle', 'block'], ['stars', 'bridge'], ['block', 'puddle']];
const BLOCKS = [
  { key: 'sheep', emoji: '🐑', line: 'Овечка на дорозі! Торкнись її!' },
  { key: 'cow', emoji: '🐮', line: 'Корівка на дорозі! Торкнись її!' },
  { key: 'duck', emoji: '🦆', line: 'Качечка на дорозі! Торкнись її!' },
  { key: 'log', emoji: '🪵', line: 'Колода на дорозі! Торкнись її!' },
];
const RIDE = { speed: 360, first: 900, gap: 1000, after: 620, size: 1.55, planks: 4, plank: 46, wait: 9 };

// { x: how far, events, jump: height, vy, wait: seconds in front of something, over, then() }
let ride = null;

const groundY = () => worldH * (isPortrait() ? 0.62 : 0.72);
const vehicleX = () => worldW * (isPortrait() ? 0.3 : 0.27);
const eventX = (e) => vehicleX() + e.at - ride.x;

function startRide(then) {
  const n = Save.data.rides, kinds = RIDES[n % RIDES.length];
  Save.data.rides++;
  Save.store();
  game.place = 'road';
  helper.dir = 1;
  helper.target = null;
  let at = RIDE.first;
  const events = kinds.map((kind, i) => {
    const e = { kind, at, laid: 0, t: 0, gone: 0 };
    if (kind === 'block') Object.assign(e, BLOCKS[n % BLOCKS.length]);
    if (kind === 'stars') e.stars = [0, 1, 2, 3, 4].map((k) => ({ dx: (k - 2) * 86, up: 70 + Math.sin((k / 4) * Math.PI) * 70, got: false }));
    at += RIDE.gap;
    return e;
  });
  ride = { x: 0, events, len: at - RIDE.gap + RIDE.after, jump: 0, vy: 0, wait: 0, over: false, then, look: n };
}

const wheelsUp = () => { if (ride.jump > 0) return; ride.vy = 560; SFX.jump(); };

// What the vehicle stands in front of, or null.
const stopAt = (e) => e.at - (e.kind === 'bridge' ? 96 : 175);
const blocked = () => ride.events.find((e) => !e.open && (e.kind === 'block' || e.kind === 'bridge') && ride.x >= stopAt(e));

function openWay(e) {
  if (e.open) return;
  if (e.kind === 'bridge') {
    e.laid++;
    SFX.countDing(e.laid);
    SFX.pop();
    Letters.say([e.laid + '!']);
    spawnFloat(String(e.laid), eventX(e) + (e.laid - 0.5) * RIDE.plank, groundY() - 60, 60);
    if (e.laid < RIDE.planks) return;
    Letters.queue(['Супер!']);
  } else {
    if (e.key === 'log') SFX.pop(); else SFX.animal(e.key);
    spawnHearts(eventX(e), groundY() - 60, 5);
    Letters.say(['Їдемо далі!']);
  }
  e.open = true;
  ride.wait = 0;
}

function rideTap(x, y) {
  if (ride.over) return;
  const e = blocked();
  if (e) { openWay(e); return; } // the whole screen is the button while the vehicle waits
  const soon = ride.events.find((q) => q.kind === 'block' && !q.open && dist(x, y, eventX(q), groundY() - 30) < 90);
  if (soon) { openWay(soon); return; }
  wheelsUp();
}

function updateRide(dt) {
  const r = ride, stop = blocked();
  if (stop) {
    if (!r.wait) {
      SFX.honk(helper.kind.horn);
      const line = stop.kind === 'bridge' ? 'Поклади дошки на місток!' : stop.line;
      Voice.say(line, { force: true, clips: [stop.kind === 'bridge' ? line + '|Збудуй міст!|Збудуй!' : line] });
    }
    r.wait += dt;
    if (r.wait > RIDE.wait) { openWay(stop); r.wait = stop.open ? 0 : RIDE.wait - 0.7; }
  }
  helper.moving = !stop;
  if (!stop) {
    const step = RIDE.speed * dt;
    r.x += step;
    helper.roll += step / RIDE.size;
    helper.bobT += dt;
  }
  if (r.vy || r.jump > 0) {
    r.jump += r.vy * dt;
    r.vy -= 1350 * dt;
    if (r.jump <= 0) { r.jump = 0; r.vy = 0; SFX.pop(); }
  }
  const gy = groundY();
  r.events.forEach((e) => {
    if (e.open) e.gone += dt;
    const near = Math.abs(e.at - r.x);
    if (e.kind === 'puddle' && !e.done && near < 60 && r.jump < 14) {
      e.done = true;
      SFX.splash();
      Voice.say('Бризки на всі боки!', { force: true });
      for (let i = 0; i < 22; i++) {
        particles.push({ type: 'spark', drop: true, x: vehicleX() + rand(-60, 60), y: gy, vx: rand(-190, 190), vy: rand(-300, -120), life: 0.8, maxLife: 0.8, r: rand(4, 9), color: i % 3 ? '#59b8e8' : '#fff' });
      }
    }
    if (e.kind === 'puddle' && !e.done && r.x > e.at + 60) { e.done = true; Voice.say('Оп!', { force: true }); }
    if (e.kind === 'stars') e.stars.forEach((s) => {
      if (s.got || Math.abs(e.at + s.dx - r.x) > 50) return;
      s.got = true; // the low ones come by themselves, the high ones fly in with a jump or a bit later
      const n = e.stars.filter((q) => q.got).length;
      SFX.countDing(n);
      spawnSparkles(vehicleX() + 20, gy - s.up, 8);
      spawnFloat(String(n), vehicleX() + 20, gy - s.up - 50, 56);
    });
  });
  if (!r.over && r.x > r.len) {
    r.over = true;
    wipe(() => { ride = null; r.then(); });
  }
}

/* ---- drawing ---- */

function drawRide() {
  const r = ride, gy = groundY(), port = isPortrait();
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, '#8ed8ff'); sky.addColorStop(1, '#e3f5ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, worldW, gy);
  drawSun();
  drawClouds();
  // Far hills, slow; near hills with what grows there, faster.
  ctx.fillStyle = season.grass[1];
  ctx.globalAlpha = 0.55;
  hills(r.x * 0.12, gy - 60, 150, 330);
  ctx.globalAlpha = 1;
  ctx.fillStyle = season.grass[0];
  hills(r.x * 0.3, gy - 20, 80, 420);
  const back = ['🌳', '🌲', '🌻'][r.look % 3], winter = season === SEASONS[2];
  for (let i = -1; i < worldW / 260 + 2; i++) {
    const shift = r.x * 0.55, k = Math.floor(shift / 260) + i, x = k * 260 - shift + 130;
    if (k % 4 === 2) farmhouse(x, gy - 34);
    else drawEmoji(winter && back === '🌻' ? '🌲' : back, x, gy - 58, 92);
  }
  ctx.fillStyle = season.grass[1];
  ctx.fillRect(0, gy - 26, worldW, worldH);
  // The road.
  ctx.fillStyle = '#b9b4a7';
  ctx.fillRect(0, gy - 12, worldW, 62);
  ctx.fillStyle = '#fff';
  for (let x = -(r.x % 90); x < worldW; x += 90) ctx.fillRect(x, gy + 26, 46, 6);
  // Grass and flowers in front.
  for (let i = -1; i < worldW / 170 + 2; i++) {
    const shift = r.x * 1.15, k = Math.floor(shift / 170) + i, x = k * 170 - shift + 80;
    ctx.fillStyle = season.tuft;
    ctx.beginPath(); ctx.ellipse(x, gy + 92, 34, 9, 0, 0, TAU); ctx.fill();
    if (k % 2 && !winter) drawEmoji('🌼', x, gy + (port ? 120 : 92), 30);
  }
  r.events.forEach((e) => drawRiver(e, gy));
  r.events.forEach((e) => drawEvent(e, gy));
  // The signpost of the village at the end.
  const end = vehicleX() + r.len + 120 - r.x;
  if (end < worldW + 100) drawEmoji('🏡', end + 40, gy - 76, 130);

  drawShadow(vehicleX(), gy + 6, 84 - r.jump * 0.2);
  ctx.save();
  ctx.translate(vehicleX(), gy + 6 - r.jump - (helper.moving ? Math.abs(Math.sin(helper.bobT * 14)) * 2 : 0));
  ctx.rotate(clamp(-r.vy / 4200, -0.13, 0.13));
  ctx.scale(RIDE.size, RIDE.size);
  drawVehicle(helper.kind, helper.roll, helper.cargo, false);
  ctx.restore();
  drawParticles();
  const stop = blocked();
  if (stop && r.wait > (r.look < 3 ? 0.4 : 3)) drawHand({ x: stop.kind === 'bridge' ? eventX(stop) + (stop.laid + 0.5) * RIDE.plank : eventX(stop), y: gy - 16 });
}

function hills(shift, y, h, step) {
  ctx.beginPath();
  ctx.moveTo(0, worldH);
  for (let x = 0; x <= worldW + 20; x += 20) ctx.lineTo(x, y - (Math.sin((x + shift) / step * TAU) * 0.5 + 0.5) * h);
  ctx.lineTo(worldW, worldH);
  ctx.closePath();
  ctx.fill();
}

function farmhouse(x, y) {
  ctx.fillStyle = '#ffd6a5'; rr(x - 44, y - 50, 88, 56, 5); ctx.fill();
  ctx.fillStyle = '#d64545';
  ctx.beginPath(); ctx.moveTo(x - 56, y - 46); ctx.lineTo(x, y - 92); ctx.lineTo(x + 56, y - 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 32, y - 32, 22, 38);
  ctx.fillStyle = '#dff4ff'; ctx.fillRect(x + 6, y - 34, 24, 20);
}

function drawRiver(e, gy) {
  const x = eventX(e);
  if (x < -300 || x > worldW + 300) return;
  if (e.kind === 'puddle') {
    ctx.fillStyle = '#59b8e8';
    ctx.beginPath(); ctx.ellipse(x, gy + 14, 84, 17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a7defa';
    ctx.beginPath(); ctx.ellipse(x - 14, gy + 10, 46, 7, 0, 0, TAU); ctx.fill();
  }
  if (e.kind !== 'bridge') return;
  const w = RIDE.planks * RIDE.plank;
  ctx.fillStyle = '#7a4f24';
  ctx.fillRect(x - 12, gy - 14, w + 24, worldH);
  ctx.fillStyle = '#59b8e8';
  ctx.fillRect(x, gy - 14, w, worldH);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  for (let k = 0; k < 6; k++) {
    const wx = x + 26 + ((k * 67) % (w - 52)), wy = gy + 40 + k * 34 + Math.sin(game.time * 2 + k) * 4;
    ctx.beginPath(); ctx.arc(wx, wy, 14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  for (let k = 0; k < RIDE.planks; k++) {
    const px = x + k * RIDE.plank;
    if (k < e.laid) {
      ctx.fillStyle = k % 2 ? '#c08038' : '#d19a55';
      rr(px + 1, gy - 14, RIDE.plank - 2, 40, 5); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
      rr(px + 3, gy - 12, RIDE.plank - 6, 36, 5); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawEvent(e, gy) {
  const x = eventX(e);
  if (x < -500 || x > worldW + 500) return;
  if (e.kind === 'stars') {
    e.stars.forEach((s, i) => {
      if (s.got) return;
      const k = 1 + Math.sin(game.time * 5 + i) * 0.08;
      ctx.fillStyle = '#ffc300'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      starPath(x + s.dx, gy - s.up, 25 * k); ctx.stroke(); ctx.fill();
    });
  }
  if (e.kind === 'block' && e.gone < 1.1) {
    // Off the road in a hop or two.
    const k = e.gone / 1.1, up = Math.abs(Math.sin(k * Math.PI * 2)) * 60;
    if (!e.gone) drawShadow(x, gy + 16, 44);
    if (e.key === 'log') drawLog(x + k * 90, gy - 8 - k * 60, k * 7);
    else {
      const to = { x: x + k * 70, y: gy + 18 - up - k * 70 }, size = 96 * (1 - k * 0.45), o = { t: game.time, blink: game.time % 3 < 0.14, happy: k > 0, arm: k ? 1 : 0, look: [-1, 0.1] };
      if (e.key === 'duck') drawDuck(to.x, to.y - 26 * (1 - k * 0.45), size * 0.85, { ...o, flip: !k, flap: k ? Math.abs(Math.sin(k * 25)) : 0 });
      else drawBeast(e.key, to.x, to.y, size, o);
    }
  }
}

function drawLog(x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#8a5a2b';
  rr(-52, -22, 104, 44, 20); ctx.fill();
  ctx.translate(38, 0);
  ctx.rotate(rot);
  ctx.fillStyle = '#e3b87a'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b98645'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.moveTo(5, 0); ctx.arc(0, 0, 5, 0, TAU); ctx.stroke();
  ctx.restore();
}
