/**
 * The recovery rules behind the headline: a job queue with leases and idempotent writes.
 *
 * - Knocking out a piece bumps its version and puts a job on the queue.
 * - A worker takes a job on a lease. If it crashes, the lease runs out and the job goes back.
 * - A write names (piece, version), so a job delivered twice changes nothing the second time.
 *
 * Pure and deterministic: time only moves through tick().
 */
export type Phase = "idle" | "pickup" | "deliver" | "ack" | "down";
export type Item = { piece: number; version: number };
export type Job = { id: number; items: Item[]; attempt: number; lease: number; worker: number };
export type Worker = { id: number; phase: Phase; elapsed: number; job: Job | null; written: number };
export type Counts = { broken: number; restored: number; redelivered: number; duplicates: number; missing: number; lost: number };

export const timing = { pickup: 420, deliver: 620, ack: 160, lease: 1700, restart: 2600 };
/** Writes happen in the second part of the delivery, once the worker has arrived. */
const ARRIVE = 0.55;

export class Recovery {
  readonly placed: Uint8Array;
  readonly version: Uint32Array;
  /** Times each piece was put back. It must always equal its version once settled. */
  readonly writes: Uint32Array;
  readonly workers: Worker[];
  recovering = true;
  private queue: Job[] = [];
  private leased = new Map<number, Job>();
  private pending: Uint8Array;
  private now = 0;
  private nextJob = 1;
  private counts = { broken: 0, restored: 0, redelivered: 0, duplicates: 0 };
  readonly batch: number;

  constructor(pieces: number, workers: number, batch: number) {
    this.batch = batch;
    this.placed = new Uint8Array(pieces).fill(1);
    this.version = new Uint32Array(pieces);
    this.writes = new Uint32Array(pieces);
    this.pending = new Uint8Array(pieces);
    this.workers = Array.from({ length: workers }, (_, id) => ({ id, phase: "idle" as Phase, elapsed: 0, job: null, written: 0 }));
  }

  /** Knocks pieces out. Returns the ones that were in place. */
  hit(pieces: Iterable<number>): number[] {
    const out: number[] = [];
    for (const p of pieces) {
      if (!this.placed[p]) continue;
      this.placed[p] = 0;
      this.version[p]!++;
      this.counts.broken++;
      out.push(p);
    }
    if (this.recovering) this.enqueue(out);
    return out;
  }

  private enqueue(pieces: number[]) {
    // A big loss gets bigger jobs, so it takes about five rounds however much is missing.
    const size = Math.max(this.batch, Math.ceil(pieces.length / (this.workers.length * 5)));
    for (let i = 0; i < pieces.length; i += size) {
      const items = pieces.slice(i, i + size).map((piece) => ({ piece, version: this.version[piece]! }));
      for (const it of items) this.pending[it.piece] = 1;
      this.queue.push({ id: this.nextJob++, items, attempt: 1, lease: 0, worker: -1 });
    }
  }

  /** Off: pieces stay lost. On again: compare what should exist with what does, and queue the gap. */
  setRecovering(on: boolean) {
    if (on === this.recovering) return;
    this.recovering = on;
    if (on) {
      const gap: number[] = [];
      this.placed.forEach((ok, p) => { if (!ok && !this.pending[p]) gap.push(p); });
      this.enqueue(gap);
    } else {
      for (const job of [...this.queue, ...this.leased.values()]) for (const it of job.items) this.pending[it.piece] = 0;
      this.queue = [];
      this.leased.clear();
      for (const w of this.workers) if (w.phase !== "down") this.rest(w);
    }
  }

  crash(id: number): boolean {
    const w = this.workers[id];
    if (!w || w.phase === "down") return false;
    // The job is left alone on purpose: nobody announces a crash. The lease has to notice.
    w.phase = "down"; w.elapsed = 0; w.job = null; w.written = 0;
    return true;
  }

  /** Moves time on and returns the pieces written, in order. */
  tick(ms: number): number[] {
    const written: number[] = [];
    // Small steps, so a slow frame gives the same result as many fast ones.
    for (let left = ms; left > 0; left -= 20) this.step(Math.min(20, left), written);
    return written;
  }

  private step(ms: number, written: number[]) {
    this.now += ms;
    for (const job of this.leased.values()) {
      if (job.lease > this.now) continue;
      this.leased.delete(job.id);
      this.counts.redelivered++;
      const holder = this.workers[job.worker];
      if (holder?.job === job) this.rest(holder);
      this.queue.unshift({ ...job, attempt: job.attempt + 1, worker: -1 });
    }
    for (const w of this.workers) {
      w.elapsed += ms;
      if (w.phase === "down") { if (w.elapsed >= timing.restart) this.rest(w); continue; }
      if (w.phase === "idle") {
        const job = this.queue.shift();
        if (!job) continue;
        job.worker = w.id; job.lease = this.now + timing.lease;
        this.leased.set(job.id, job);
        w.job = job; w.phase = "pickup"; w.elapsed = 0; w.written = 0;
        continue;
      }
      const job = w.job!;
      if (w.phase === "pickup" && w.elapsed >= timing.pickup) { w.phase = "deliver"; w.elapsed = 0; }
      else if (w.phase === "deliver") {
        const part = (w.elapsed / timing.deliver - ARRIVE) / (1 - ARRIVE);
        const due = Math.min(job.items.length, Math.floor(part * job.items.length + 1e-9));
        while (w.written < due) this.write(job.items[w.written++]!, written);
        if (w.elapsed >= timing.deliver) { w.phase = "ack"; w.elapsed = 0; }
      } else if (w.phase === "ack" && w.elapsed >= timing.ack) { this.leased.delete(job.id); this.rest(w); }
    }
  }

  private write(it: Item, written: number[]) {
    if (this.version[it.piece] !== it.version || this.placed[it.piece]) { this.counts.duplicates++; return; }
    this.placed[it.piece] = 1; this.pending[it.piece] = 0;
    this.writes[it.piece]!++;
    this.counts.restored++;
    written.push(it.piece);
  }

  private rest(w: Worker) { w.phase = "idle"; w.elapsed = 0; w.job = null; w.written = 0; }

  get busy() { return this.queue.length > 0 || this.leased.size > 0; }
  /** Nothing is queued, leased or restarting. */
  get settled() { return !this.busy && this.workers.every((w) => w.phase === "idle"); }
  totals(): Counts {
    let missing = 0, lost = 0;
    this.placed.forEach((ok, p) => { if (!ok) { missing++; if (!this.pending[p]) lost++; } });
    return { ...this.counts, missing, lost };
  }
}
