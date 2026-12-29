import { Recovery, timing, type Counts, type Worker } from "../../../core/recovery.ts";
import type { Letters } from "./letters.ts";

type Mode = "home" | "free" | "carried" | "settling";
type Shard = {
  hx: number; hy: number; poly: number[]; box: [number, number, number, number]; ax: number; ay: number;
  mode: Mode; x: number; y: number; vx: number; vy: number; rot: number; spin: number; rest: number; by: number; ox: number; oy: number; age: number;
};
type Marker = { x: number; y: number; roll: number; fromX: number; fromY: number; phase: Worker["phase"]; vy: number };
export type Snapshot = Counts & { settled: boolean; pieces: number; workers: number; down: number };

const SETTLE = 240;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const noise = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Draws the headline as shards and moves them the way the recovery rules say. It never decides an outcome itself. */
export class Stage {
  private ctx: CanvasRenderingContext2D;
  private rules!: Recovery;
  private shards: Shard[] = [];
  private markers: Marker[] = [];
  private clean = document.createElement("canvas");
  private wall = document.createElement("canvas");
  private atlas = document.createElement("canvas");
  private w = 0; private h = 0; private dpr = 1; private cell = 20; private floor = 0; private side = 0; private radius = 14;
  private ink = "#141414"; private ground = "#ffd400";
  private raf = 0; private last = 0; private visible = true; private crashNext = false; private patched = false; private lastReport = 0;
  private drag: { x: number; y: number } | null = null;
  touched = false;

  private canvas: HTMLCanvasElement;
  private report: (s: Snapshot) => void;
  still: boolean;
  constructor(canvas: HTMLCanvasElement, report: (s: Snapshot) => void, still: boolean) {
    this.canvas = canvas; this.report = report; this.still = still;
    this.ctx = canvas.getContext("2d")!;
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
  }

  layout(letters: Letters, left: number, top: number, width: number) {
    const recovering = this.rules?.recovering ?? true;
    const css = getComputedStyle(this.canvas);
    this.ink = css.color; this.ground = css.getPropertyValue("--stage").trim() || this.ground;
    this.w = this.canvas.clientWidth; this.h = this.canvas.clientHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [this.canvas, this.clean, this.wall]) { c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr); }
    const small = width < 640;
    this.cell = small ? Math.max(10, width / 32) : Math.max(15, width / 64);
    this.radius = small ? 11 : 16;
    this.floor = this.h - 2; this.side = left;

    const g = this.clean.getContext("2d", { willReadFrequently: true })!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.clean.width, this.clean.height);
    const k = (width / letters.width) * this.dpr;
    g.setTransform(k, 0, 0, k, left * this.dpr, top * this.dpr);
    g.fillStyle = this.ink; g.fill(new Path2D(letters.d));
    g.setTransform(1, 0, 0, 1, 0, 0);

    this.cut(g, left, top, width, (letters.height * width) / letters.width);
    this.rules = new Recovery(this.shards.length, small ? 5 : 8, small ? 7 : 9);
    this.rules.setRecovering(recovering);
    this.markers = this.rules.workers.map((_, i) => ({ x: this.park(i), y: this.floor - this.radius, roll: i, fromX: 0, fromY: 0, phase: "idle", vy: 0 }));
    this.reblit(); this.draw(); this.send(true);
  }

  /** Splits the drawn words into shards along a jittered grid, and keeps a sprite of each one. */
  private cut(g: CanvasRenderingContext2D, left: number, top: number, width: number, height: number) {
    const s = this.cell, over = s * 0.25, d = this.dpr;
    const cols = Math.ceil((width + over * 2) / s), rows = Math.ceil((height + over * 2) / s);
    const x0 = left - over, y0 = top - over;
    const corner = (c: number, r: number): [number, number] => {
      const n = r * (cols + 1) + c;
      return [x0 + (c + (c && c < cols ? (noise(n) - 0.5) * 0.62 : 0)) * s, y0 + (r + (r && r < rows ? (noise(n + 0.5) - 0.5) * 0.62 : 0)) * s];
    };
    const px = g.getImageData(0, 0, this.clean.width, this.clean.height).data;
    this.shards = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const pts = [corner(c, r), corner(c + 1, r), corner(c + 1, r + 1), corner(c, r + 1)];
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const bx = Math.floor(Math.min(...xs)) - 1, by = Math.floor(Math.min(...ys)) - 1;
      const bw = Math.ceil(Math.max(...xs)) + 1 - bx, bh = Math.ceil(Math.max(...ys)) + 1 - by;
      let inked = false;
      for (let y = Math.max(0, by); y < Math.min(this.h, by + bh) && !inked; y += 1) for (let x = Math.max(0, bx); x < Math.min(this.w, bx + bw); x += 1)
        if (px[(Math.floor(y * d) * this.clean.width + Math.floor(x * d)) * 4 + 3]! > 8) { inked = true; break; }
      if (!inked) continue;
      const hx = (xs[0]! + xs[1]! + xs[2]! + xs[3]!) / 4, hy = (ys[0]! + ys[1]! + ys[2]! + ys[3]!) / 4;
      this.shards.push({ hx, hy, poly: pts.flat(), box: [bx, by, bw, bh], ax: 0, ay: 0, mode: "home", x: hx, y: hy, vx: 0, vy: 0, rot: 0, spin: 0, rest: 0, by: -1, ox: 0, oy: 0, age: 0 });
    }
    const tile = Math.ceil(s * 1.7) + 4, across = Math.max(1, Math.floor(2000 / (tile * d)));
    this.atlas.width = across * tile * d; this.atlas.height = Math.ceil(this.shards.length / across) * tile * d;
    const a = this.atlas.getContext("2d")!;
    this.shards.forEach((p, i) => {
      p.ax = (i % across) * tile; p.ay = Math.floor(i / across) * tile;
      a.save(); a.setTransform(d, 0, 0, d, (p.ax - p.box[0]) * d, (p.ay - p.box[1]) * d);
      this.trace(a, p, 0.5); a.clip();
      a.drawImage(this.clean, 0, 0, this.w, this.h); a.restore();
    });
  }
  private trace(g: CanvasRenderingContext2D, p: Shard, grow: number) {
    g.beginPath();
    for (let i = 0; i < 8; i += 2) {
      const x = p.poly[i]!, y = p.poly[i + 1]!, l = Math.hypot(x - p.hx, y - p.hy) || 1;
      g.lineTo(x + ((x - p.hx) / l) * grow, y + ((y - p.hy) / l) * grow);
    }
    g.closePath();
  }
  private sprite(g: CanvasRenderingContext2D, p: Shard, x: number, y: number) {
    const [, , w, h] = p.box, d = this.dpr;
    g.drawImage(this.atlas, p.ax * d, p.ay * d, w * d, h * d, x, y, w, h);
  }
  private reblit() {
    const g = this.wall.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.wall.width, this.wall.height); g.drawImage(this.clean, 0, 0);
    this.patched = false;
  }
  private hole(p: Shard) {
    const g = this.wall.getContext("2d")!;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalCompositeOperation = "destination-out";
    this.trace(g, p, 0.7); g.fill(); g.globalCompositeOperation = "source-over"; this.patched = true;
  }
  private stitch(p: Shard) {
    const g = this.wall.getContext("2d")!;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.sprite(g, p, p.box[0], p.box[1]); p.mode = "home";
  }
  private park(i: number) { return this.w - this.side - this.radius - 2 - i * (this.radius * 2 + 7); }

  /* What the visitor can do */
  private near(x: number, y: number, r: number) {
    const out: number[] = [];
    this.shards.forEach((p, i) => { if ((p.hx - x) ** 2 + (p.hy - y) ** 2 < r * r) out.push(i); });
    return out;
  }
  private knock(ids: number[], x: number, y: number, vx: number, vy: number) {
    for (const i of this.rules.hit(ids)) {
      const p = this.shards[i]!;
      this.hole(p);
      const a = Math.atan2(p.hy - y, p.hx - x), f = 90 + Math.random() * 230;
      Object.assign(p, { mode: "free", x: p.hx, y: p.hy, vx: Math.cos(a) * f + vx, vy: Math.sin(a) * f * 0.7 + vy - 130, rot: 0, spin: (Math.random() - 0.5) * 14, rest: Math.random() ** 2 * this.cell * 1.6, by: -1 });
    }
    this.wake();
  }
  private point(e: PointerEvent) { const b = this.canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  private down = (e: PointerEvent) => {
    if (e.button) return;
    this.touched = true;
    const at = this.point(e);
    const i = this.markers.findIndex((m) => Math.hypot(m.x - at.x, m.y - at.y) < this.radius + 9);
    if (i >= 0) { this.crash(i); return; }
    this.drag = at;
    this.canvas.setPointerCapture(e.pointerId);
    this.knock(this.near(at.x, at.y, this.cell * 2.4), at.x, at.y, 0, 0);
  };
  private move = (e: PointerEvent) => {
    const at = this.point(e);
    if (!this.drag) return;
    const from = this.drag, len = Math.hypot(at.x - from.x, at.y - from.y);
    if (len < 3) return;
    const ids = new Set<number>();
    for (let t = 0; t <= len; t += this.cell * 0.6) for (const i of this.near(from.x + ((at.x - from.x) * t) / len, from.y + ((at.y - from.y) * t) / len, this.cell * 1.25)) ids.add(i);
    const push = Math.min(260, len * 9);
    this.knock([...ids], at.x, at.y, ((at.x - from.x) / len) * push, ((at.y - from.y) / len) * push);
    this.drag = at;
  };
  private up = () => { this.drag = null; };

  strike(x1: number, y1: number, x2: number, y2: number, r: number) {
    const ids = new Set<number>();
    for (let t = 0; t <= 1; t += 0.02) for (const i of this.near(this.w * (x1 + (x2 - x1) * t), this.floor * (y1 + (y2 - y1) * t), this.cell * r)) ids.add(i);
    this.knock([...ids], this.w * (x1 + x2) / 2, this.floor * (y1 + y2) / 2, 120, 0);
  }
  demolish() { this.touched = true; this.knock(this.shards.map((_, i) => i), this.w / 2, this.floor * 0.4, 0, 0); }
  /** Waits for a worker that is mid-delivery, because that is the crash worth surviving. */
  crashOne() {
    this.touched = true;
    if (this.rules.recovering && !this.rules.busy) this.strike(0.2 + Math.random() * 0.4, 0.1, 0.5 + Math.random() * 0.3, 0.6, 1.8);
    this.crashNext = true; this.wake();
  }
  setRecovering(on: boolean) { this.touched = true; this.rules.setRecovering(on); this.wake(); }
  private crash(i: number) {
    if (!this.rules.crash(i)) return;
    this.markers[i]!.vy = -160; this.wake();
  }

  /* Time */
  setVisible(on: boolean) { this.visible = on; if (on) this.wake(); }
  private wake() { if (!this.raf && this.visible) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  private frame = (t: number) => {
    this.raf = 0;
    const ms = Math.min(50, Math.max(0, t - this.last)); this.last = t;
    if (this.crashNext) {
      const w = this.rules.workers.find((x) => x.phase === "ack" || (x.phase === "deliver" && x.written > 0)) ?? (this.rules.busy ? undefined : this.rules.workers.find((x) => x.phase === "idle"));
      if (w) { this.crashNext = false; this.crash(w.id); }
    }
    for (const i of this.rules.tick(ms)) {
      const p = this.shards[i]!;
      if (this.still) this.stitch(p);
      else { p.mode = "settling"; p.age = 0; p.ox = p.x; p.oy = p.y; p.spin = p.rot; }
    }
    if (!this.still) { this.moveMarkers(ms); this.moveShards(ms); }
    const totals = this.rules.totals();
    if (this.patched && !totals.missing && this.shards.every((p) => p.mode === "home")) this.reblit();
    this.draw();
    const asleep = this.rules.settled && !this.crashNext && this.shards.every((p) => p.mode === "home" || (p.mode === "free" && (this.still || (p.vx === 0 && p.vy === 0)))) &&
      (this.still || this.markers.every((m, i) => Math.abs(m.x - this.park(i)) < 0.5));
    if (asleep || t - this.lastReport > 90) { this.lastReport = t; this.send(asleep); }
    if (!asleep && this.visible) this.raf = requestAnimationFrame(this.frame);
  };
  private send(settled: boolean) {
    this.report({ ...this.rules.totals(), settled, pieces: this.shards.length, workers: this.markers.length, down: this.rules.workers.filter((w) => w.phase === "down").length });
  }
  private moveMarkers(ms: number) {
    this.rules.workers.forEach((w, i) => {
      const m = this.markers[i]!, r = this.radius;
      if (m.phase !== w.phase) { m.phase = w.phase; m.fromX = m.x; m.fromY = m.y; }
      const before = m.x;
      if (w.phase === "down") {
        m.vy += 0.0021 * ms * 1000; m.y += (m.vy * ms) / 1000;
        if (m.y > this.floor - r) { m.y = this.floor - r; m.vy = 0; }
      } else if (w.phase === "idle") {
        const f = 1 - Math.exp(-ms / 110);
        m.x += (this.park(i) - m.x) * f; m.y += (this.floor - r - m.y) * f;
        if (Math.abs(this.park(i) - m.x) < 0.5) m.x = this.park(i);
      } else {
        const items = w.job!.items.map((it) => this.shards[it.piece]!);
        const home = w.phase !== "pickup";
        const tx = items.reduce((a, p) => a + (home ? p.hx : p.x), 0) / items.length;
        const ty = items.reduce((a, p) => a + (home ? p.hy : p.y), 0) / items.length;
        const t = ease(clamp(w.elapsed / (home ? timing.deliver * 0.62 : timing.pickup)));
        if (w.phase !== "ack") { m.x = m.fromX + (tx - m.fromX) * t; m.y = Math.min(this.floor - r, m.fromY + (ty - m.fromY) * t); }
        if (w.phase === "deliver") w.job!.items.forEach((it, n) => {
          const p = this.shards[it.piece]!;
          if (p.mode !== "free" || this.rules.version[it.piece] !== it.version) return;
          const a = n * 2.4, d = r * 0.7 + Math.sqrt(n) * this.cell * 0.42;
          p.mode = "carried"; p.by = i; p.ox = Math.cos(a) * d; p.oy = Math.sin(a) * d;
        });
      }
      m.roll += (m.x - before) / r;
    });
  }
  private moveShards(ms: number) {
    const s = ms / 1000;
    for (let i = 0; i < this.shards.length; i++) {
      const p = this.shards[i]!;
      if (p.mode === "carried") {
        const w = this.rules.workers[p.by]!, m = this.markers[p.by]!;
        if (w.phase === "deliver" && w.job?.items.some((it) => it.piece === i)) {
          const f = 1 - Math.exp(-ms / 45);
          p.x += (m.x + p.ox - p.x) * f; p.y += (m.y + p.oy - p.y) * f; p.rot *= 1 - f * 0.4;
        } else { p.mode = "free"; p.vx = (Math.random() - 0.5) * 120; p.vy = -60; p.spin = (Math.random() - 0.5) * 9; }
      } else if (p.mode === "settling") {
        p.age += ms;
        const t = 1 - (1 - clamp(p.age / SETTLE)) ** 3;
        p.x = p.ox + (p.hx - p.ox) * t; p.y = p.oy + (p.hy - p.oy) * t; p.rot = p.spin * (1 - t);
        if (p.age >= SETTLE) this.stitch(p);
      } else if (p.mode === "free" && (p.vx || p.vy)) {
        p.vy += 2100 * s; p.x += p.vx * s; p.y += p.vy * s; p.rot += p.spin * s;
        const edge = this.side + this.cell / 2, base = this.floor - this.cell * 0.4 - p.rest;
        if (p.x < edge) { p.x = edge; p.vx *= -0.4; } else if (p.x > this.w - edge) { p.x = this.w - edge; p.vx *= -0.4; }
        if (p.y > base) { p.y = base; p.vx *= 0.55; p.spin *= 0.4; p.vy *= -0.28; if (Math.abs(p.vy) < 45) { p.vx = p.vy = p.spin = 0; } }
      }
    }
  }

  private draw() {
    const g = this.ctx, d = this.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.patched) { g.globalAlpha = 0.13; g.drawImage(this.clean, 0, 0); g.globalAlpha = 1; }
    g.drawImage(this.wall, 0, 0);
    if (!this.still) for (const p of this.shards) {
      if (p.mode === "home") continue;
      const cos = Math.cos(p.rot) * d, sin = Math.sin(p.rot) * d;
      g.setTransform(cos, sin, -sin, cos, p.x * d, p.y * d);
      this.sprite(g, p, p.box[0] - p.hx, p.box[1] - p.hy);
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    this.markers.forEach((m, i) => this.marker(g, m, this.rules.workers[i]!.phase === "down"));
  }
  /** A crash-test target: the worker's quarters turn as it rolls. */
  private marker(g: CanvasRenderingContext2D, m: Marker, down: boolean) {
    const r = this.radius;
    g.save(); g.translate(m.x, m.y); g.rotate(down ? Math.PI / 4 : m.roll);
    g.lineWidth = 2.5; g.strokeStyle = this.ink; g.fillStyle = this.ground;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    if (down) { g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(-r * 0.5, 0); g.lineTo(r * 0.5, 0); g.moveTo(0, -r * 0.5); g.lineTo(0, r * 0.5); g.stroke(); }
    else {
      g.lineWidth = 6; g.strokeStyle = this.ground; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = this.ink; g.stroke();
      g.fillStyle = this.ink;
      for (const a of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a, a + Math.PI / 2); g.fill(); }
    }
    g.restore();
  }

  destroy() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.visible = false;
    this.canvas.removeEventListener("pointerdown", this.down); this.canvas.removeEventListener("pointermove", this.move);
    this.canvas.removeEventListener("pointerup", this.up); this.canvas.removeEventListener("pointercancel", this.up);
  }
}
