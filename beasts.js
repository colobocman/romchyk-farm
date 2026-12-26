/* The animals of «Весела Ферма», drawn instead of emoji: they blink, look
 * where they are told and chew. Used by index.html, errands.js and road.js.
 * A beast stands on (0, 0) and is about 100 units tall without the ears. */
'use strict';

const BEASTS = {
  rabbit:  { body: '#cfd8dc', belly: '#ffffff', inner: '#f8bbd0', nose: '#ec407a' },
  cow:     { body: '#ffffff', belly: '#fde7ee', patch: '#4e4a48', foot: '#6d5a52', low: 6 },
  sheep:   { body: '#ffffff', belly: '#ffffff', skin: '#f3d9c4', ear: '#c9a58c', foot: '#8d6e63', arm: '#f3d9c4', nose: '#8d6e63' },
  chicken: { body: '#ffffff', belly: '#fff3d6', arm: '#eadfca', foot: '#fb8c00', beak: '#fb8c00' },
  pig:     { body: '#f8a5c2', belly: '#fcd0df', nose: '#ef7ba3', foot: '#d9668f', low: 9 },
  goat:    { body: '#e2cfb4', belly: '#fff8ec', horn: '#8d6e4f', foot: '#6d5a52', nose: '#6d4c41' },
  horse:   { body: '#b0703f', belly: '#e3c09a', mane: '#5d3a1f', foot: '#4a2f1b', low: 10 },
  chick:   { body: '#ffd54f', belly: '#fff0b3', arm: '#fbc02d', foot: '#fb8c00', beak: '#fb8c00' },
};
const DARK = '#2b2d42', LIPS = '#8e2430';

const oval = (c, x, y, rx, ry, color, rot = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const spike = (c, x, y, w, h, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y - h); c.lineTo(x + w, y); c.closePath(); c.fill(); };
const bow = (c, x, y, r, from, to, w, color) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, from, to); c.stroke(); };
const both = (fn) => [-1, 1].forEach(fn);

// What tells one from another: `back` is behind the body, `face` is on it.
const FEATURES = {
  rabbit: {
    back(c, k) { both((d) => { oval(c, d * 14, -97, 9, 25, k.body, d * 0.16); oval(c, d * 14, -95, 4.5, 17, k.inner, d * 0.16); }); },
  },
  cow: {
    back(c, k) { both((d) => { oval(c, d * 17, -90, 5, 13, '#e0c78f', d * 0.5); oval(c, d * 41, -72, 14, 8, k.patch, d * 0.3); oval(c, d * 41, -71, 8, 4, '#f3a9bf', d * 0.3); }); },
    face(c, k) { oval(c, -21, -64, 14, 18, k.patch, 0.5); oval(c, 27, -22, 9, 14, k.patch, -0.3); oval(c, 0, -40, 22, 14, '#f8bbd0'); both((d) => oval(c, d * 8, -44, 2.4, 3.2, '#ad6a80')); },
  },
  sheep: {
    back(c, k) { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; oval(c, Math.cos(a) * 36, -46 + Math.sin(a) * 37, 14, 14, i % 2 ? '#f1f3f6' : k.body); } both((d) => oval(c, d * 41, -60, 13, 7, k.ear, d * 0.4)); },
    face(c, k) { oval(c, 0, -53, 29, 26, k.skin); [-18, 18, 0].forEach((x) => oval(c, x, -80 - (x ? 0 : 5), 13, 12, k.body)); },
  },
  chicken: {
    back(c) { [-11, 0, 11].forEach((x) => oval(c, x, -90 - (x ? 0 : 6), 9, 10, '#e53935')); },
    face(c) { both((d) => oval(c, d * 4, -32, 4.5, 8, '#e53935')); },
  },
  pig: {
    back(c, k) { both((d) => { c.save(); c.translate(d * 23, -74); c.rotate(d * 0.5); spike(c, 0, 0, 14, 25, k.body); spike(c, 0, -3, 7, 14, k.nose); c.restore(); }); },
    face(c, k) { oval(c, 0, -46, 15, 10, k.nose); both((d) => oval(c, d * 5, -46, 2.6, 4.4, '#ad1457')); },
  },
  goat: {
    back(c, k) {
      both((d) => {
        c.strokeStyle = k.horn; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(d * 11, -84); c.quadraticCurveTo(d * 13, -106, d * 27, -108); c.stroke();
        oval(c, d * 42, -64, 15, 7, k.body, d * 0.45); oval(c, d * 42, -63, 9, 3.6, '#e9a9a0', d * 0.45);
      });
    },
    face(c, k) { oval(c, 0, -64, 8, 23, k.belly); spike(c, 0, -34, 9, -21, '#ffffff'); },
  },
  horse: {
    back(c, k) {
      [[-34, -34], [-37, -50], [-33, -66], [-23, -81]].forEach(([x, y]) => oval(c, x, y, 13, 13, k.mane)); // the mane falls to one side
      both((d) => { c.save(); c.translate(d * 19, -80); c.rotate(d * 0.2); spike(c, 0, 0, 10, 29, k.body); spike(c, 0, -3, 5, 17, '#7d4a26'); c.restore(); });
    },
    face(c, k) { oval(c, 0, -69, 6, 20, '#fff6e6'); oval(c, -5, -87, 13, 9, k.mane, 0.35); oval(c, 0, -40, 23, 17, k.belly); both((d) => oval(c, d * 9, -45, 2.6, 3.4, '#8a5a35')); },
  },
  chick: {
    back(c, k) { [-0.5, 0, 0.5].forEach((a) => oval(c, a * 18, -93, 4, 11, k.body, a)); },
  },
};

// All that does not move is painted once and then only copied.
const coats = new Map();
const COAT = { w: 132, h: 136, k: 2.5 }; // units, and pixels in a unit
function coat(key) {
  let pic = coats.get(key);
  if (pic) return pic;
  const k = BEASTS[key], f = FEATURES[key], c = (pic = document.createElement('canvas')).getContext('2d');
  pic.width = COAT.w * COAT.k; pic.height = COAT.h * COAT.k;
  c.scale(COAT.k, COAT.k);
  c.translate(COAT.w / 2, COAT.h - 8);
  // A thin darker rim: a white sheep must be seen on snow and on a pale board.
  c.shadowColor = 'rgba(60, 50, 40, 0.55)'; c.shadowBlur = 2.5 * COAT.k;
  if (f.back) f.back(c, k);
  both((d) => oval(c, d * 17, -4, 13, 7, k.foot || k.body));
  oval(c, 0, -46, 38, 43, k.body);
  c.shadowBlur = 0;
  oval(c, 0, -28, 25, 23, k.belly);
  if (f.face) f.face(c, k);
  coats.set(key, pic);
  return pic;
}

/* Draws a beast that stands on (x, y), `size` pixels tall without the ears.
 * o: look [x, y] from -1 to 1, blink, happy, chew, open (waits for a bite), arm 0..1, t the clock. */
function drawBeast(key, x, y, size, o = {}, rot = 0, sx = 1, sy = 1) {
  const k = BEASTS[key], c = ctx, t = o.t || 0, [lx, ly] = o.look || [0, 0], low = k.low || 0;
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  c.scale(size / 100 * sx, size / 100 * sy);
  c.drawImage(coat(key), -COAT.w / 2, 8 - COAT.h, COAT.w, COAT.h);
  both((d) => { // paws or wings
    c.save(); c.translate(d * 33, -44); c.rotate(-d * (0.3 + (o.arm || 0) * 1.9));
    oval(c, d * 2, 12, 8, 16, 'rgba(60, 50, 40, 0.16)'); oval(c, d * 2, 11, 7.4, 15.4, k.arm || k.body);
    c.restore();
  });
  both((d) => {
    const ex = d * 14, ey = -59;
    if (o.happy) bow(c, ex, ey + 3, 7, Math.PI * 1.1, Math.PI * 1.9, 4, DARK);
    else if (o.blink) bow(c, ex, ey - 3, 7, Math.PI * 0.15, Math.PI * 0.85, 4, DARK);
    else {
      oval(c, ex, ey, 10.4, 10.4, 'rgba(60, 50, 40, 0.3)'); oval(c, ex, ey, 9.6, 9.6, '#fff');
      oval(c, ex + lx * 3.4, ey + ly * 3.4, 5.8, 5.8, DARK); oval(c, ex + lx * 3.4 - 2, ey + ly * 3.4 - 2, 2, 2, '#fff');
    }
    oval(c, d * 26, -45, o.chew ? 8 : 6, o.chew ? 6.5 : 4, 'rgba(255, 110, 130, 0.45)');
  });
  const bite = o.chew ? Math.abs(Math.sin(t * 12)) : o.open ? 1 : 0;
  if (k.beak) {
    if (bite) { c.fillStyle = '#c62828'; c.beginPath(); c.moveTo(-7, -46); c.lineTo(7, -46); c.lineTo(0, -37 + bite * 8); c.closePath(); c.fill(); }
    c.fillStyle = k.beak; c.beginPath(); c.moveTo(-9, -49 - bite * 2); c.lineTo(9, -49 - bite * 2); c.lineTo(0, -37 - bite * 4); c.closePath(); c.fill();
  } else {
    if (k.nose && !low) oval(c, 0, -49, 5, 3.6, k.nose);
    if (o.chew) oval(c, 0, -40 + low, 9 - bite * 2, 2.5 + bite * 6, LIPS);
    else if (o.open) oval(c, 0, -38 + low, 8, 8, LIPS);
    else if (o.happy) { c.fillStyle = LIPS; c.beginPath(); c.arc(0, -43 + low, 9, 0, Math.PI); c.closePath(); c.fill(); }
    else bow(c, 0, -46 + low, 7, Math.PI * 0.2, Math.PI * 0.8, 3, DARK);
    if (key === 'rabbit' && !o.chew && !o.open) { c.fillStyle = '#fff'; c.fillRect(-3.5, -40 + low, 7, 5); }
  }
  c.restore();
}

// In a row of pictures, in a box, on a board: the middle is given, as for an emoji.
const youngOf = (key) => (key === 'chicken' ? 'chick' : key);
function drawBeastAt(key, x, y, size, rot = 0, scl = 1, o) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  drawBeast(key, 0, size * 0.53 * scl, size * 0.95 * scl, o);
  ctx.restore();
}

// Swims, dives and comes up again; `dive` goes from 0 to 1, `flap` lifts the wing.
function drawDuck(x, y, size, o = {}) {
  const c = ctx, dive = o.dive || 0, s = size / 50;
  c.save();
  c.translate(x, y);
  c.scale(s * (o.flip ? -1 : 1), s);
  if (o.swim) { c.beginPath(); c.rect(-60, -90, 120, 90 + 14); c.clip(); } // the part under water is not seen
  if (dive) { c.translate(0, Math.sin(dive * Math.PI) * 12); c.rotate(Math.sin(dive * Math.PI) * 1.9); }
  c.fillStyle = '#8d6e4f';
  c.beginPath(); c.moveTo(-22, -4); c.lineTo(-37, -16); c.lineTo(-27, 5); c.closePath(); c.fill();
  oval(c, -4, 2, 25, 15, '#b08a62');
  oval(c, 4, 5, 15, 10, '#e8d3b4');
  oval(c, 14, -5, 9, 12, '#fff');
  c.save(); c.translate(-2, -3); c.rotate(-(o.flap || 0) * 0.9); oval(c, -10, 2, 15, 8.5, '#8d6e4f', 0.12); oval(c, -14, 4, 7, 3.4, '#4a78c2', 0.12); c.restore();
  oval(c, 16, -21, 13, 13, '#2e8b57');
  c.fillStyle = '#ffa726';
  c.beginPath(); c.moveTo(26, -25); c.quadraticCurveTo(42, -22, 40, -16 + (o.open || 0) * 3); c.quadraticCurveTo(32, -13, 25, -15); c.closePath(); c.fill();
  if (o.blink) bow(c, 19, -26, 4, Math.PI * 0.15, Math.PI * 0.85, 2.6, DARK);
  else { oval(c, 19, -24, 4.8, 4.8, '#fff'); oval(c, 20, -24, 2.9, 2.9, DARK); }
  c.restore();
}
