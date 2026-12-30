/**
 * The five demos. This is the only file to edit when one goes live:
 *   url         final address
 *   live        true once the address opens; until then the card says "Opens soon"
 *   screenshot  path of a real screenshot in web/public/shots, 1600x1000, e.g. "/shots/relayflow.webp".
 *               null shows a line drawing, labelled as a drawing.
 *   alt         what the screenshot shows
 */
import { demoUrl } from "./site";

export type DemoId = "relayflow" | "fleetline" | "meterly" | "answerdesk" | "querykite";
export type Demo = { id: DemoId; title: string; kind: string; problem: string; tryFirst: string; tech: string; url: string; live: boolean; screenshot: string | null; alt: string };

export const demos: Demo[] = [
  {
    id: "relayflow", title: "Relayflow", kind: "Workflow automation with AI steps",
    problem: "Your team copies the same details between tools every day, and nobody notices when a step is missed.",
    tryFirst: "Run the refund workflow, kill the worker halfway, and watch it carry on from the same step.",
    tech: "TypeScript, Node.js, durable execution, approvals",
    url: demoUrl("relayflow"), live: true, screenshot: "/shots/relayflow.webp", alt: "A refund workflow waiting for approval, with one worker killed and the interrupted step finished on its second try",
  },
  {
    id: "fleetline", title: "Fleetline", kind: "Real-time dispatch",
    problem: "Orders, drivers and delays change by the second, and your dispatcher is working from an old screen.",
    tryFirst: "Close all five bridges and read why each order went to that rider.",
    tech: "Go, TypeScript, real-time streaming, routing",
    url: demoUrl("fleetline"), live: true, screenshot: "/shots/fleetline.webp", alt: "A live city map of riders and orders beside a written reason for each assignment",
  },
  {
    id: "meterly", title: "Meterly", kind: "Usage-based billing",
    problem: "You charge for what customers use, and can’t explain an invoice when someone questions it.",
    tryFirst: "Send the same usage events four extra times and check that the bill doesn’t move.",
    tech: "TypeScript, Node.js, SQL, double-entry ledger",
    url: demoUrl("meterly"), live: true, screenshot: "/shots/meterly.webp", alt: "A sample invoice with its history and ledger entries",
  },
  {
    id: "answerdesk", title: "Answerdesk", kind: "AI support desk",
    problem: "Support answers the same questions all day, but you can’t let a bot make things up or issue refunds.",
    tryFirst: "Draft a reply, approve the refund, then try to trick it into paying a refund it shouldn’t.",
    tech: "TypeScript, Node.js, hybrid search, MCP",
    url: demoUrl("answerdesk"), live: true, screenshot: "/shots/answerdesk.webp", alt: "A drafted reply with each claim joined to the policy line behind it",
  },
  {
    id: "querykite", title: "QueryKite", kind: "Ask-your-data analytics",
    problem: "Every simple question about the business waits for the one person who can write SQL.",
    tryFirst: "Ask “Why did orders in Germany fall on 17 November?” and check its working.",
    tech: "TypeScript, a columnar SQL engine, live updates",
    url: demoUrl("querykite"), live: true, screenshot: "/shots/querykite.webp", alt: "Revenue by country as a map, with a word-by-word reading of the question",
  },
];
