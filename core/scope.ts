/** Turns a visitor's choices into a first outline. Plain rules: same choices, same outline. */
export type Need = "api" | "ai" | "realtime" | "billing" | "data" | "rescue";
export type Stage = "idea" | "prototype" | "live";
export type Load = "small" | "steady" | "spiky";
export type Limit = "money" | "personal" | "uptime" | "legacy" | "budget" | "deadline";
export type Choices = { needs: Need[]; stage: Stage; load: Load; limits: Limit[] };

export const needs: { id: Need; label: string }[] = [
  { id: "api", label: "A backend or API" },
  { id: "ai", label: "An AI agent or automation" },
  { id: "realtime", label: "Live updates" },
  { id: "billing", label: "Billing or payments" },
  { id: "data", label: "Reports and data" },
  { id: "rescue", label: "Fix something slow or unreliable" },
];
export const stages: { id: Stage; label: string }[] = [
  { id: "idea", label: "An idea" }, { id: "prototype", label: "A prototype" }, { id: "live", label: "Live with users" },
];
export const loads: { id: Load; label: string }[] = [
  { id: "small", label: "Light" }, { id: "steady", label: "Steady and growing" }, { id: "spiky", label: "Heavy, with spikes" },
];
export const limits: { id: Limit; label: string }[] = [
  { id: "money", label: "It handles money" },
  { id: "personal", label: "It holds personal data" },
  { id: "uptime", label: "It can’t go down" },
  { id: "legacy", label: "It must fit systems we already have" },
  { id: "budget", label: "The budget is tight" },
  { id: "deadline", label: "There’s a fixed date" },
];

export type Part = { name: string; tech: string; why: string };
export type Outline = {
  parts: Part[]; skip: string[];
  milestones: { name: string; see: string }[];
  risks: { risk: string; plan: string }[];
  questions: string[];
};

export function outline(c: Choices): Outline {
  const need = new Set(c.needs), lim = new Set(c.limits);
  const money = need.has("billing") || lim.has("money");
  const onlyRescue = need.has("rescue") && need.size === 1;
  const big = c.load === "spiky";
  const events = big || (need.has("realtime") && c.load === "steady");
  const jobs = !events && (need.has("ai") || need.has("billing") || need.has("data") || lim.has("legacy"));

  const parts: Part[] = [];
  const add = (name: string, tech: string, why: string) => parts.push({ name, tech, why });

  if (onlyRescue) {
    add("Measurement first", "Traces, slow-query log", "Shows where the time and the errors really come from, before anything is changed.");
    add("Your current system", "Kept in place", "Most slow systems need a few targeted fixes, not a rewrite.");
  } else {
    add("API", big ? "Go" : "Node.js, TypeScript", big ? "Handles many requests at once on few machines, and does the minimum before it replies." : "One service that owns the rules. Quick to change while the product is still moving.");
  }
  if (need.has("rescue") && !onlyRescue) add("Tracing on the old system", "Traces, slow-query log", "Finds the real bottleneck so new work doesn’t inherit it.");
  if (!onlyRescue) add("Database", "PostgreSQL", money ? "Holds the truth in transactions, so a payment is either fully recorded or not at all." : "Holds the truth in one place. It covers far more than most products ever need.");
  if (onlyRescue ? c.load !== "small" : big) add("Cache", "Redis", "Takes repeated reads off the database when traffic spikes.");
  if (events) add("Event stream", "Kafka", "Absorbs bursts and lets other parts react without slowing the customer down.");
  if (jobs) add("Background jobs", "A queue table in PostgreSQL", "Slow work runs behind the reply, with retries. No extra server to run yet.");
  if (need.has("realtime")) add("Live channel", "WebSocket or SSE", "Sends changes as they happen, and catches people up after a dropped connection.");
  if (need.has("ai")) add("Agent", "Model API, tools over MCP", "Works from your own sources, shows where answers came from, and asks a person before it acts.");
  if (money) add("Ledger", "Append-only records", "Every charge has a key, so a retry can’t charge twice. Totals can always be recalculated.");
  if (need.has("data")) add("Reporting", big ? "A read copy fed by events" : "Views on a read copy", "Heavy questions never slow down the product itself.");
  if (lim.has("legacy")) add("Adapter", "One service boundary", "Keeps your existing system’s quirks in one place, so either side can change.");

  const skip: string[] = [];
  if (!events && !onlyRescue) skip.push("Kafka. A queue in the database is enough at this size, and can be swapped later.");
  if (!onlyRescue && !big) skip.push("Microservices. One well-divided service is cheaper to run and easier to change.");
  if (onlyRescue) skip.push("A rewrite. It’s only worth discussing if the measurements call for it.");
  if (need.has("ai")) skip.push("Training a model. Good context and checks usually do more, sooner.");
  if (big && !onlyRescue) skip.push("More than one region, until there’s a clear reason to pay for it.");
  if (lim.has("budget") && need.size > 1) skip.push(`Doing everything at once. Start with ${names([first(c.needs)])} and add the rest once it’s in use.`);

  const milestones: Outline["milestones"] = [];
  const m = (name: string, see: string) => milestones.push({ name, see });
  if (need.has("rescue")) m("Find the cause", "A ranked list of what is slow or failing, with evidence for each.");
  if (!onlyRescue) m(c.stage === "prototype" ? "Keep or replace" : "One thin path, live", c.stage === "prototype" ? "A short review of the prototype, and one real path running on solid ground." : "The smallest useful version, running at a private address from the start.");
  if (need.has("rescue")) m("First fixes", "The biggest cause fixed and measured again, before and after.");
  if (need.has("api")) m("Core features", "The main actions working end to end, with tests and API docs.");
  if (need.has("billing")) m("Charges and invoices", "Test-mode charges, retries and refunds that all add up.");
  if (need.has("ai")) m("The agent, supervised", "Real examples answered with sources, and a score on a question set you choose.");
  if (need.has("realtime")) m("Live updates", "Two screens in step, including after one loses its connection.");
  if (need.has("data")) m("Reports", "Your most-asked questions answered from real data.");
  if (big || lim.has("uptime")) m("Break it on purpose", "A load test and a failure drill, with the results written down.");
  m(c.stage === "live" ? "Gradual release and handover" : "Launch and handover", c.stage === "live" ? "Released to a few users first, with a way back. Then docs and a walkthrough." : "Running in your accounts, with docs, alerts and a walkthrough.");

  const risks: Outline["risks"] = [];
  const r = (risk: string, plan: string) => risks.push({ risk, plan });
  if (money) r("Someone is charged twice, or not at all", "Unique keys on every charge, and a daily check against the payment provider.");
  if (need.has("ai")) r("The agent is confidently wrong", "Sources on every answer, a test set, and approval before anything that can’t be undone.");
  if (lim.has("personal")) r("Personal data leaks or spreads", "Collect less, limit who can read it, keep it out of logs, and agree where it is stored.");
  if (lim.has("uptime")) r("A dependency goes down and takes you with it", "Timeouts, limited retries and a planned fallback for each one.");
  if (big) r("A spike overwhelms the slowest part", "Limits at the front door, a queue behind it, and a load test before launch.");
  if (lim.has("legacy")) r("The existing system behaves differently from its docs", "Test the riskiest connection first, before building on top of it.");
  if (need.has("realtime")) r("Updates arrive late, twice or out of order", "Number every update so a screen can spot a gap and catch up.");
  if (need.has("data")) r("Two reports give different numbers", "Define each measure once, in one place, and reuse it.");
  if (c.stage === "live") r("A change breaks things for current users", "Small releases, each with a tested way back.");
  if (lim.has("deadline")) r("The date arrives before everything is finished", "Agree now what can wait, and keep a working version at every step.");
  if (need.has("rescue")) r("The obvious cause turns out to be the wrong one", "Change one thing at a time and measure each one.");
  if (need.has("ai") && (lim.has("budget") || big)) r("Model costs grow with use", "A spending limit per customer, caching, and smaller models where they do the job.");
  if (risks.length < 2) r("We build something nobody uses", "Put the first version in front of real users before adding to it.");
  if (risks.length < 2) r("The scope grows quietly", "New ideas go on a list, and we decide on them at the weekly demo.");

  const questions: string[] = [];
  if (need.has("rescue")) questions.push("When did it get slow or start failing, and what changed around then?");
  if (need.has("ai")) questions.push("What should the agent never do without asking a person?");
  if (money) questions.push("Which payment provider and currencies do you use?");
  if (need.has("realtime")) questions.push("How late can an update be before it matters?");
  if (need.has("data")) questions.push("Which three questions do people ask most?");
  if (lim.has("personal")) questions.push("Which countries are your users in?");
  if (lim.has("deadline")) questions.push("What is the date, and what must be ready by then?");
  if (lim.has("legacy")) questions.push("Is there a test version of the existing system?");
  if (c.stage === "idea") questions.push("Who is the first person who will use this?");
  if (c.stage !== "idea") questions.push("What works well today and must not change?");

  return { parts, skip, milestones, risks: risks.slice(0, 6), questions: questions.slice(0, 4) };
}

const first = (list: Need[]) => needs.find((n) => list.includes(n.id))!.id;
const phrase: Record<Need, string> = { api: "a backend or API", ai: "an AI agent or automation", realtime: "live updates", billing: "billing or payments", data: "reports and data", rescue: "fixing something slow or unreliable" };
export function names(list: Need[]): string {
  const t = needs.filter((n) => list.includes(n.id)).map((n) => phrase[n.id]);
  return t.length < 2 ? (t[0] ?? "") : `${t.slice(0, -1).join(", ")} and ${t.at(-1)}`;
}
const label = <T extends string>(list: { id: T; label: string }[], id: T) => list.find((x) => x.id === id)!.label;

export function asText(c: Choices, o = outline(c)): string {
  return [
    `Need: ${names(c.needs)}`,
    `Stage: ${label(stages, c.stage)}`,
    `Traffic: ${label(loads, c.load)}`,
    ...(c.limits.length ? [`Also: ${limits.filter((l) => c.limits.includes(l.id)).map((l) => l.label).join("; ")}`] : []),
    "", "Parts:", ...o.parts.map((p) => `- ${p.name} (${p.tech})`),
    "", "Milestones:", ...o.milestones.map((x, i) => `${i + 1}. ${x.name}`),
    "", "Risks:", ...o.risks.map((x) => `- ${x.risk}`),
  ].join("\n");
}
/** Some mail apps cut links at about 2,000 characters, so this drops detail to stay below that. */
export function mailto(address: string, c: Choices): string {
  const head = "Hi Bhaveet,\n\nI used the project scoper on your site. In my own words, the project is:\n\n[a sentence or two here]\n\n";
  const link = (body: string) => `mailto:${address}?subject=${encodeURIComponent(`Project: ${names(c.needs)}`)}&body=${encodeURIComponent(body.replace(/’/g, "'").replace(/\n/g, "\r\n"))}`;
  let lines = asText(c).split("\n"), url = link(head + lines.join("\n"));
  while (url.length > 1900) {
    lines = lines.slice(0, -1);
    url = link(`${head}${lines.join("\n").trimEnd()}\n(shortened)`);
  }
  return url;
}
