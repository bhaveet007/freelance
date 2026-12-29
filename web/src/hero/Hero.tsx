import { useEffect, useRef, useState } from "react";
import { site } from "../content/site.ts";
import { tall, wide } from "./letters.ts";
import { Stage, type Snapshot } from "./stage.ts";

const query = (q: string) => window.matchMedia(q);

export function Hero() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null);
  const [now, setNow] = useState<Snapshot | null>(null);
  const [on, setOn] = useState(true);
  const [said, setSaid] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = canvas.current!, frame = box.current!;
    const calm = query("(prefers-reduced-motion: reduce)"), dark = query("(prefers-color-scheme: dark)");
    let s: Stage;
    try {
      s = new Stage(el, (snap) => {
        setNow(snap);
        if (snap.settled && snap.broken) setSaid(snap.lost ? `${snap.lost} pieces are lost. Recovery is off.` : `All ${snap.broken} pieces are back. None lost, none placed twice.`);
      }, calm.matches);
    } catch { setFailed(true); return; }
    stage.current = s;
    let width = 0, timer = 0;
    const place = () => {
      const svg = [...frame.querySelectorAll<SVGSVGElement>("svg.words")].find((x) => x.getBoundingClientRect().width > 0);
      if (!svg) return;
      const a = frame.getBoundingClientRect(), b = svg.getBoundingClientRect();
      s.layout(svg.classList.contains("tall") ? tall : wide, b.left - a.left, b.top - a.top, b.width);
      frame.dataset.ready = "true";
    };
    place(); width = frame.clientWidth;
    // Phones resize the window when the address bar hides. Only a new width needs a new layout.
    const sized = new ResizeObserver(() => { if (frame.clientWidth !== width) { width = frame.clientWidth; place(); } });
    sized.observe(frame);
    const seen = new IntersectionObserver(([e]) => s.setVisible(e!.isIntersecting));
    seen.observe(frame);
    const still = () => { s.still = calm.matches; place(); };
    calm.addEventListener("change", still); dark.addEventListener("change", place);
    // One opening hit, so it's clear the headline is alive.
    if (!calm.matches) timer = window.setTimeout(() => { if (!s.touched && window.scrollY < 200) s.strike(0.3, 0.02, 0.62, 0.72, 1.7); }, 1100);
    return () => { clearTimeout(timer); sized.disconnect(); seen.disconnect(); calm.removeEventListener("change", still); dark.removeEventListener("change", place); s.destroy(); };
  }, []);

  const counts: [string, number, boolean?][] = [
    ["Knocked out", now?.broken ?? 0], ["Put back", now?.restored ?? 0],
    ["Jobs rescued from a crash", now?.redelivered ?? 0], ["Repeats ignored", now?.duplicates ?? 0], ["Lost", now?.lost ?? 0, true],
  ];
  return (
    <section className="hero" aria-labelledby="headline">
      <div className="yard" ref={box}>
        <h1 id="headline">
          <span className="sr">Software that survives</span>
          <svg className="words wide" viewBox={`0 0 ${wide.width} ${wide.height}`} aria-hidden="true"><path d={wide.d} /></svg>
          <svg className="words tall" viewBox={`0 0 ${tall.width} ${tall.height}`} aria-hidden="true"><path d={tall.d} /></svg>
        </h1>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="hero-foot">
        <div className="pitch">
          <p className="lead">I’m Bhaveet Kumar. I design and build backends, AI agents and real-time systems for founders and product teams worldwide.</p>
          <p className="acts"><a className="btn solid" href="#scope">Outline your project</a><a className="btn" href="#demos">See five demos</a></p>
        </div>
        {!failed && (
          <div className="rig">
            <p className="dare"><strong>Try to break the headline.</strong> Tap it or drag across it. Then crash a worker, the round markers, while it repairs.</p>
            <div className="rig-buttons">
              <button type="button" className="btn" disabled={!now} onClick={() => stage.current?.demolish()}>Knock it all down</button>
              <button type="button" className="btn" disabled={!now} onClick={() => stage.current?.crashOne()}>Crash a worker</button>
              <button type="button" className="switch" role="switch" aria-checked={on} disabled={!now} onClick={() => { stage.current?.setRecovering(!on); setOn(!on); }}><i aria-hidden="true" />Recovery</button>
            </div>
            <dl className="counts">
              {counts.map(([label, n, alarm]) => <div key={label} className={alarm && n ? "alarm" : undefined}><dt>{label}</dt><dd>{n}</dd></div>)}
            </dl>
            <p className="sr" role="status">{said}</p>
            <details className="why">
              <summary>What’s really happening</summary>
              <p>The headline is cut into {now ? now.pieces : "hundreds of"} pieces. Each missing piece goes on a queue, and {now ? now.workers : "several"} workers put them back. A worker only borrows a job, so if it crashes, the job goes to another. Every write carries a key, so a repeated job changes nothing.</p>
              <p>The same rules stop a payment being lost or charged twice. This is a small simulation of them running in your browser, tested with 500 runs of random crashes.</p>
            </details>
          </div>
        )}
      </div>
      <noscript><p className="noscript">The interactive parts need JavaScript. Everything else works without it, or write to <a href={`mailto:${site.email}`}>{site.email}</a>.</p></noscript>
    </section>
  );
}
