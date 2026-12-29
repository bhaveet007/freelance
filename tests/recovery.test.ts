import assert from "node:assert/strict";
import { test } from "node:test";
import { Recovery } from "../core/recovery.ts";

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const settle = (r: Recovery, max = 3_000_000) => { let t = 0; while (!r.settled && t < max) { r.tick(20); t += 20; } assert.ok(r.settled, "never settled"); };
const whole = (r: Recovery) => {
  assert.ok(r.placed.every((x) => x === 1), "a piece is missing");
  assert.deepEqual([...r.writes], [...r.version], "a piece was written a different number of times than it was broken");
  const c = r.totals();
  assert.equal(c.lost, 0); assert.equal(c.missing, 0);
};

test("puts back everything that was knocked out", () => {
  const r = new Recovery(100, 4, 6);
  assert.equal(r.hit([1, 2, 3, 3, 50]).length, 4);
  settle(r); whole(r);
  assert.equal(r.totals().restored, 4);
});

test("a crash after writing but before the acknowledgement does not write twice", () => {
  const r = new Recovery(20, 2, 4);
  r.hit([0, 1, 2, 3]);
  while (r.workers[0]!.phase !== "ack") r.tick(20);
  r.crash(0);
  settle(r); whole(r);
  assert.equal(r.totals().duplicates, 4);
  assert.equal(r.totals().redelivered, 1);
});

test("a piece broken again while its old job is in flight is still restored once per break", () => {
  const r = new Recovery(8, 3, 4);
  r.hit([0, 1, 2, 3]);
  while (!r.placed[0]) r.tick(20);
  r.hit([0]);
  settle(r); whole(r);
  assert.equal(r.version[0], 2);
});

test("with recovery off pieces stay lost, and turning it on finds them", () => {
  const r = new Recovery(50, 3, 5);
  r.setRecovering(false);
  r.hit([4, 5, 6]);
  r.tick(10_000);
  assert.equal(r.totals().lost, 3);
  r.setRecovering(true);
  settle(r); whole(r);
});

test("500 seeded runs with random hits, crashes and switches lose nothing and duplicate nothing", () => {
  let crashes = 0, redelivered = 0, duplicates = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const rand = rng(seed), r = new Recovery(120, 1 + Math.floor(rand() * 7), 1 + Math.floor(rand() * 8));
    for (let i = 0; i < 150; i++) {
      const x = rand();
      if (x < 0.15) r.hit(Array.from({ length: 1 + Math.floor(rand() * 40) }, () => Math.floor(rand() * 120)));
      else if (x < 0.35) { if (r.crash(Math.floor(rand() * r.workers.length))) crashes++; }
      else if (x < 0.38) r.setRecovering(!r.recovering);
      r.tick(Math.floor(rand() * 400));
      for (let p = 0; p < 120; p++) assert.equal(r.writes[p], r.version[p]! - (r.placed[p] ? 0 : 1), `seed ${seed}: piece ${p}`);
    }
    r.setRecovering(true);
    settle(r); whole(r);
    const c = r.totals(); redelivered += c.redelivered; duplicates += c.duplicates;
  }
  assert.ok(crashes > 1000 && redelivered > 100 && duplicates > 100, "the runs were too gentle to prove anything");
});

test("one slow frame gives the same result as many fast ones", () => {
  const a = new Recovery(60, 3, 4), b = new Recovery(60, 3, 4);
  for (const r of [a, b]) r.hit([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  a.tick(2000); for (let i = 0; i < 100; i++) b.tick(20);
  assert.deepEqual(a.totals(), b.totals());
});
