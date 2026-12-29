import { useEffect, useState } from "react";
import { faq, proof, services, steps } from "./content/copy.ts";
import { demos, type Demo } from "./content/demos.ts";
import { base, codeUrl, site } from "./content/site.ts";
import { Hero } from "./hero/Hero.tsx";
import { Scoper } from "./Scoper.tsx";
import { Sketch } from "./Sketch.tsx";

const Mark = () => <svg className="mark" viewBox="-17 -17 34 34" aria-hidden="true"><circle r="15" /><path d="M0 0V-15A15 15 0 0 1 15 0ZM0 0V15A15 15 0 0 1-15 0Z" /></svg>;

function DemoCard({ d }: { d: Demo }) {
  return (
    <article className="demo" id={`demo-${d.id}`} aria-labelledby={`name-${d.id}`}>
      <figure>
        {d.screenshot ? <img src={base + d.screenshot.slice(1)} alt={d.alt} width="1600" height="1000" loading="lazy" decoding="async" /> : <><Sketch id={d.id} /><figcaption>Drawing</figcaption></>}
      </figure>
      <div className="demo-text">
        <h3 id={`name-${d.id}`}>{d.title}</h3>
        <p className="kind">{d.kind}</p>
        <p>{d.problem}</p>
        <p><strong>Try this first:</strong> {d.tryFirst}</p>
        <p className="tech">{d.tech}</p>
        {d.live ? <p className="open"><a className="btn" href={d.url}>Open {d.title}</a> <a href={codeUrl(d.id)}>Read the code</a></p> : <p className="soon">Opens soon</p>}
      </div>
    </article>
  );
}

function Clocks() {
  const [text, setText] = useState("");
  useEffect(() => {
    const tell = () => {
      const f = (timeZone?: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", weekday: "short", timeZone }).format(new Date());
      const you = f(), me = f(site.zone);
      setText(you === me ? `It’s ${me} for both of us.` : `It’s ${you} for you and ${me} for me.`);
    };
    tell();
    const t = setInterval(tell, 20_000);
    return () => clearInterval(t);
  }, []);
  return <p className="clocks">{text || "I’m in Delhi NCR, India (UTC+5:30)."}</p>;
}

function CopyEmail() {
  const [done, setDone] = useState("");
  return <><button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(site.email); setDone("Copied"); } catch { setDone("Select the address above to copy it"); } }}>Copy address</button><span role="status" className="copied">{done}</span></>;
}

export function App() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top">
      <a className="who" href="#top"><Mark />{site.name}</a>
      <nav aria-label="Main"><a href="#demos">Demos</a><a href="#build">What I build</a><a href="#proof">Experience</a><a href="#scope">Scope a project</a><a href="#contact">Contact</a></nav>
    </header>
    <main id="main" tabIndex={-1}>
      <Hero />

      <section id="demos" className="band">
        <header className="intro"><h2>Don’t take my word for it</h2><p>Five demonstration products I designed and built, each around a problem companies pay to solve. They aren’t client work, and their data is made up.</p></header>
        <div className="demos">{demos.map((d) => <DemoCard key={d.id} d={d} />)}</div>
      </section>

      <section id="build" className="band tint">
        <header className="intro"><h2>What I can build for you</h2></header>
        <div className="services">
          {services.map((s) => {
            const d = demos.find((x) => x.id === s.demo);
            return <article key={s.name}><h3>{s.name}</h3><p>{s.when}</p><p><strong>You get:</strong> {s.get}{d && <> <a href={`#demo-${d.id}`}>See {d.title}</a></>}</p></article>;
          })}
        </div>
      </section>

      <section id="proof" className="band">
        <header className="intro"><h2>What I’ve run in production</h2><p>I’m a Principal Software Engineer with about 7.5 years’ experience. The first three below I did as an employee of a large Indian fintech, so I don’t name the clients.</p></header>
        <div className="proof">
          {proof.map((p) => <article key={p.title}><p className="figure"><b>{p.figure}</b> <span>{p.unit}</span></p><div><h3>{p.title}</h3><p>{p.text}</p>{p.link && <p><a href={p.link.href}>{p.link.label}</a></p>}</div></article>)}
        </div>
        <p className="tools"><strong>Tools I use:</strong> Go, Node.js, TypeScript, Kafka, Redis, PostgreSQL, MySQL, MongoDB, DynamoDB, Elasticsearch, AWS and MCP.</p>
      </section>

      <section id="scope" className="band tint">
        <header className="intro"><h2>Outline your project</h2><p>Pick what fits. You get the architecture I’d start from, what I’d leave out, and what could go wrong. It’s a starting point for a call, not a quote.</p></header>
        <Scoper />
      </section>

      <section id="how" className="band">
        <header className="intro"><h2>How we’d work together</h2></header>
        <ol className="steps">{steps.map((s) => <li key={s.name}><h3>{s.name}</h3><p>{s.text}</p><p className="yours"><strong>You have:</strong> {s.yours}</p></li>)}</ol>
      </section>

      <section id="faq" className="band faq">
        <header className="intro"><h2>Fair questions</h2></header>
        <div>{faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>
    </main>
    <footer id="contact" className="contact">
      <h2>Tell me what’s breaking, or what doesn’t exist yet</h2>
      <a className="mail" href={`mailto:${site.email}?subject=${encodeURIComponent("Project enquiry")}`}>{site.email}</a>
      <p className="row"><CopyEmail /></p>
      <div className="facts"><Clocks /><p>Pricing: agreed per project after a short call.</p>
        <p className="links"><a href={site.portfolio}>Portfolio</a><a href={site.github}>GitHub</a><a href={site.linkedin}>LinkedIn</a></p></div>
      <p className="fine">Built by <a href={site.portfolio}>{site.name}</a>. No cookies, no tracking.</p>
    </footer>
  </>;
}
