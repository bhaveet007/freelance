import type { DemoId } from "./demos.ts";

export const services: { name: string; when: string; get: string; demo?: DemoId }[] = [
  { name: "Backends and APIs", when: "You have a product to build, or one that has outgrown its first version.", get: "A documented API, a sound database design, tests, and a setup your next engineer can follow.", demo: "relayflow" },
  { name: "AI agents and automation", when: "Skilled people spend hours on work that follows a pattern.", get: "Agents that use your own data, show their sources, and stop for approval before they act.", demo: "answerdesk" },
  { name: "Real-time systems", when: "People need to see the same thing at the same moment, and act on it.", get: "Live updates that recover from dropped connections and hold up when traffic jumps.", demo: "fleetline" },
  { name: "Billing and data", when: "Money or numbers have to be right, and explainable later.", get: "Charges that can’t happen twice, records that add up, and reports people trust.", demo: "meterly" },
  { name: "Rescue work", when: "Something is slow, keeps failing, or nobody dares to change it.", get: "The real cause, found by measuring. Then targeted fixes, and alerts so you hear about trouble first." },
];

export const proof: { figure: string; unit: string; title: string; text: string; link?: { label: string; href: string } }[] = [
  { figure: "50K+", unit: "transactions a second", title: "A trading platform, built from scratch", text: "I led backend architecture and development. Critical paths answer in about 10–20 ms, and the platform met banking security standards." },
  { figure: "99.9%+", unit: "uptime", title: "Investment, insurance and analytics backends", text: "I own systems that process tens of millions of events a day for millions of users. After resilience work, production incidents fell by about 30%." },
  { figure: "Millions", unit: "of requests a day", title: "Savings accounts opened over video", text: "I built and scaled the backend that let customers open an account without visiting a branch, under banking compliance rules." },
  { figure: "Any byte", unit: "is a safe place to crash", title: "ledgerd, open source", text: "A money-transfer service in Go. Its tests cut the log at every byte and check that it recovers correctly each time.", link: { label: "Read the ledgerd code", href: "https://github.com/bhaveet007/ledgerd" } },
  { figure: "78%", unit: "right passage in the top five", title: "groundwork-mcp, open source", text: "Gives AI agents exact file and line references. Measured on 32 labelled questions, and the README covers where it falls short.", link: { label: "Read the groundwork-mcp code", href: "https://github.com/bhaveet007/groundwork-mcp" } },
];

export const steps: { name: string; text: string; yours: string }[] = [
  { name: "A short call", text: "You explain the problem and I ask questions. If I’m not the right person, I’ll say so.", yours: "A clear view of whether this is worth doing" },
  { name: "A written scope", text: "What gets built, what doesn’t, the milestones, the price and what counts as finished.", yours: "A document you can hold me to" },
  { name: "A demo every week", text: "You use the working software, not a status report. We change course while it’s still cheap.", yours: "Something running, every week" },
  { name: "Handover", text: "Code, docs and a walkthrough. The aim is that your team can run it without me.", yours: "A system you can run yourselves" },
];

export const faq: { q: string; a: string }[] = [
  { q: "Will our working hours overlap?", a: "I work from Delhi NCR, India, which is UTC+5:30. My afternoon is Europe’s morning, and my evening is morning on the US east coast. We agree on fixed hours for calls before we start, and handle the rest in writing." },
  { q: "Who owns the code?", a: "That goes in the contract before work starts. What I’d suggest: you own the code written for you once it’s paid for, it lives in your repository from the first day, and any open-source parts are listed with their licences." },
  { q: "Will you sign an NDA?", a: "Send it over and I’ll read it before we go into detail. A first call can usually stay general enough not to need one." },
  { q: "How will I know what’s going on?", a: "There’s a working demo every week. How we talk between demos, by email, chat or your issue tracker, is something we agree on at the start. If something slips, you hear it from me when I know, not on the due date." },
  { q: "How much does it cost?", a: "Pricing: agreed per project after a short call. The price goes in the written scope, next to what it covers." },
  { q: "Are the demos client projects?", a: "No. They’re demonstration products I designed and built to show how I work. The companies and data in them are made up." },
  { q: "Can you work with our team and existing code?", a: "Yes. I’d ask for access to read the code first, then start with one small change so we can both see how it goes." },
];
