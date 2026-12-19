// Physics tests: the solver is read straight out of mag-builder.html (between the PHYSICS markers).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'mag-builder.html'), 'utf8');
const m = html.match(/\/\/ ==== PHYSICS-BEGIN ====([\s\S]*)\/\/ ==== PHYSICS-END ====/);
const lib = new Function(m[1] + '; return { World, PRESETS, buildPreset, edgesByDistance, R, L, D };')();
const { World, buildPreset, edgesByDistance, R, L, D } = lib;

function preset(name) { const w = new World(); buildPreset(w, name, () => 0); return w; }
function simulate(w, seconds) { w.startTest(); for (let i = 0; i < seconds * 60; i++) w.step(1 / 60, 'test'); return w; }

test('presets are built with exact rod geometry', () => {
  for (const name of Object.keys(lib.PRESETS)) {
    const w = preset(name);
    for (const r of w.rods) {
      const [a, b] = r.e;
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - L) < 1e-6, name);
      assert.ok(r.j[0] && r.j[1], name + ': every rod joins two spheres');
    }
    for (const s of w.spheres) assert.ok(s.p.y >= R - 1e-6, name + ': above the table');
  }
});

test('triangulated structures stand under gravity', () => {
  for (const name of ['Tetrahedron', 'Octahedron', 'Icosahedron', 'Octet tower']) {
    const w = preset(name), h0 = w.height();
    simulate(w, 5);
    assert.strictEqual(w.broken, 0, name + ' lost a joint');
    assert.ok(w.height() > h0 - 0.5, name + ' sagged');
  }
});

test('a single-layer square wall falls over', () => {
  const w = preset('Square wall (collapses)'), h0 = w.height();
  simulate(w, 5);
  assert.ok(w.height() < h0 / 2);
});

test('rods stay their length within 1 mm in a tall tower', () => {
  const w = simulate(preset('Octet tower'), 3);
  for (const r of w.rods) {
    const [a, b] = r.e;
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - L) < 0.1);
  }
});

test('pulling hard enough tears a joint off', () => {
  const w = preset('Tetrahedron');
  w.startTest();
  const top = w.spheres.reduce((a, b) => (a.p.y > b.p.y ? a : b));
  w.drag = { p: top.p, x: top.p.x, y: top.p.y + 30, z: top.p.z };
  for (let i = 0; i < 120; i++) w.step(1 / 60, 'test');
  assert.ok(w.broken > 0);
});

test('a falling free rod end snaps onto a sphere', () => {
  const w = new World();
  const s = w.addSphere(0, R, 0);
  const r = w.addRod(0, 2 * R + 0.5, 0, 0, 2 * R + 0.5 + L, 0);
  simulate(w, 1);
  assert.strictEqual(r.j[0], s);
});

test('build mode relaxes a slightly wrong bridge to one rod length', () => {
  const w = new World();
  const a = w.addSphere(0, R, 0), b = w.addSphere(D + 0.4, R, 0);
  w.rodBetween(a, b, 0);
  for (let i = 0; i < 20; i++) w.step(1 / 60, 'build');
  assert.ok(Math.abs(Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y, a.p.z - b.p.z) - D) < 0.01);
});

test('caps cannot overlap on a sphere', () => {
  const w = new World();
  const s = w.addSphere(0, 5, 0);
  w.rodFrom(s, 1, 0, 0, 0);
  assert.strictEqual(w.hasRoom(s, Math.cos(0.5), Math.sin(0.5), 0), false);   // ~29 degrees away
  assert.strictEqual(w.hasRoom(s, Math.cos(1.1), Math.sin(1.1), 0), true);    // ~63 degrees away
});

test('save format round-trips', () => {
  const w = preset('Icosahedron');
  const w2 = new World();
  w2.fromJSON(JSON.parse(JSON.stringify(w.toJSON())));
  assert.strictEqual(w2.spheres.length, 12);
  assert.strictEqual(w2.rods.length, 30);
  assert.strictEqual(w2.fric.length, w.fric.length);
  assert.ok(edgesByDistance([[0, 0, 0], [1, 0, 0]]).E.length === 1);
});

test('deleting a sphere keeps its rods, with free ends', () => {
  const w = preset('Tetrahedron');
  w.removeSphere(w.spheres[0]);
  assert.strictEqual(w.spheres.length, 3);
  assert.strictEqual(w.rods.length, 6);
  assert.strictEqual(w.rods.filter(r => !r.j[0] || !r.j[1]).length, 3);
  assert.ok(w.fric.every(f => f.a.j.includes(f.s) && f.b.j.includes(f.s)));
});

test('deleting a sphere with its rods removes them too', () => {
  const w = preset('Tetrahedron');
  w.removeSphere(w.spheres[0], true);
  assert.strictEqual(w.spheres.length, 3);
  assert.strictEqual(w.rods.length, 3);
});

test('a sphere put back where it was picks up the free rod ends', () => {
  const w = preset('Octahedron');
  const s = w.spheres[0], { x, y, z } = s.p;
  w.removeSphere(s);
  const s2 = w.addSphere(x, y, z);
  assert.strictEqual(w.captureFreeEnds(s2), 4);
  assert.ok(w.rods.every(r => r.j[0] && r.j[1]));
});

// horizontal chain of `n` rods (each ending in a sphere) out of the side of a rigid tower
function cantilever(n) {
  const w = preset('Octet tower');
  let root = null, bd = -1;
  for (const s of w.spheres) { if (Math.abs(s.p.y - 12) > 2) continue; const d = Math.hypot(s.p.x, s.p.z); if (d > bd) { bd = d; root = s; } }
  const a0 = Math.atan2(root.p.z, root.p.x);
  let u = null;
  for (let t = 0; t < 72 && !u; t++) {
    const a = a0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 0.087;
    if (w.hasRoom(root, Math.cos(a), 0, Math.sin(a))) u = [Math.cos(a), Math.sin(a)];
  }
  let A = root;
  for (let i = 0; i < n; i++) { const S = w.addSphere(A.p.x + u[0] * D, A.p.y, A.p.z + u[1] * D); w.rodBetween(A, S, 0); A = S; }
  const y0 = A.p.y;
  w.startTest(0);
  for (let i = 0; i < 480; i++) w.step(1 / 60, 'test');
  return y0 - A.p.y;
}

test('one horizontal rod with a sphere stays up', () => {
  assert.ok(cantilever(1) < 0.5);
});

test('two horizontal rods in a row fold down', () => {
  assert.ok(cantilever(2) > 5);
});
