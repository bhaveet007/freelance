import { useEffect, useMemo, useState } from "react";
import { asText, limits, loads, mailto, needs, outline, stages, type Choices } from "../../core/scope.ts";
import { site } from "./content/site.ts";

const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export function Scoper() {
  const [c, set] = useState<Choices>({ needs: ["api", "ai"], stage: "idea", load: "small", limits: [] });
  const o = useMemo(() => outline(c), [c]);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  useEffect(() => { setCopied(""); }, [c]);
  const empty = c.needs.length === 0;
  const copy = async () => { try { await navigator.clipboard.writeText(asText(c)); setCopied("yes"); } catch { setCopied("no"); } };

  return (
    <div className="scoper">
      <form onSubmit={(e) => e.preventDefault()}>
        <fieldset><legend>What do you need?</legend><div className="picks">
          {needs.map((n) => <label key={n.id}><input type="checkbox" checked={c.needs.includes(n.id)} onChange={() => set({ ...c, needs: toggle(c.needs, n.id) })} /><span>{n.label}</span></label>)}
        </div></fieldset>
        <fieldset><legend>What do you have today?</legend><div className="picks">
          {stages.map((n) => <label key={n.id}><input type="radio" name="stage" checked={c.stage === n.id} onChange={() => set({ ...c, stage: n.id })} /><span>{n.label}</span></label>)}
        </div></fieldset>
        <fieldset><legend>How much traffic?</legend><div className="picks">
          {loads.map((n) => <label key={n.id}><input type="radio" name="load" checked={c.load === n.id} onChange={() => set({ ...c, load: n.id })} /><span>{n.label}</span></label>)}
        </div></fieldset>
        <fieldset><legend>Anything else that matters?</legend><div className="picks">
          {limits.map((n) => <label key={n.id}><input type="checkbox" checked={c.limits.includes(n.id)} onChange={() => set({ ...c, limits: toggle(c.limits, n.id) })} /><span>{n.label}</span></label>)}
        </div></fieldset>
      </form>
      <div className="outline">
        {empty ? <p className="none">Pick at least one thing you need, and an outline appears here.</p> : <>
          <p className="sr" role="status">Outline updated: {o.parts.length} parts, {o.milestones.length} milestones, {o.risks.length} risks.</p>
          <h3>What I’d build</h3>
          <ol className="parts">{o.parts.map((p) => <li key={p.name}><strong>{p.name}</strong> <em>{p.tech}</em><p>{p.why}</p></li>)}</ol>
          <h3>What I’d leave out for now</h3>
          <ul className="plain">{o.skip.map((s) => <li key={s}>{s}</li>)}</ul>
          <h3>Milestones, and what you’d see at each</h3>
          <ol className="stones">{o.milestones.map((m) => <li key={m.name}><strong>{m.name}</strong><span>{m.see}</span></li>)}</ol>
          <h3>What could go wrong</h3>
          <dl className="risks">{o.risks.map((r) => <div key={r.risk}><dt>{r.risk}</dt><dd>{r.plan}</dd></div>)}</dl>
          <h3>What I’d ask you first</h3>
          <ul className="plain">{o.questions.map((q) => <li key={q}>{q}</li>)}</ul>
          <div className="send">
            <a className="btn solid" href={mailto(site.email, c)}>Email me this outline</a>
            <button type="button" className="btn" onClick={copy}>{copied === "yes" ? "Copied" : "Copy as text"}</button>
            <p role="status">{copied === "no" ? "Your browser blocked copying. The email button has the same text." : "The email opens in your own mail app, so you can edit it before sending. This page stores nothing and sends nothing."}</p>
          </div>
        </>}
      </div>
    </div>
  );
}
