import assert from "node:assert/strict";
import { test } from "node:test";
import { asText, limits, loads, mailto, needs, outline, stages, type Choices } from "../core/scope.ts";

const subsets = <T>(list: T[]) => Array.from({ length: 2 ** list.length }, (_, m) => list.filter((_, i) => m & (1 << i)));
const all: Choices[] = subsets(needs.map((n) => n.id)).filter((n) => n.length).flatMap((n) =>
  stages.flatMap((s) => loads.flatMap((l) => subsets(limits.map((x) => x.id)).map((k) => ({ needs: n, stage: s.id, load: l.id, limits: k })))));

test(`every combination gives a complete outline that fits in an email link`, () => {
  assert.equal(all.length, 63 * 3 * 3 * 64);
  for (const c of all) {
    const o = outline(c), at = JSON.stringify(c);
    assert.ok(o.parts.length >= 2 && o.milestones.length >= 2 && o.risks.length >= 2 && o.skip.length >= 1 && o.questions.length >= 1, at);
    assert.equal(new Set(o.parts.map((p) => p.name)).size, o.parts.length, at);
    assert.equal(new Set(o.milestones.map((p) => p.name)).size, o.milestones.length, at);
    assert.doesNotMatch(asText(c), /undefined|null/);
    const url = mailto("a@b.co", c);
    assert.ok(url.length <= 1900, `${url.length} ${at}`);
    assert.ok(url.startsWith("mailto:a@b.co?subject=Project"));
    // Never recommends a tool and advises against it in the same breath.
    assert.ok(!(o.parts.some((p) => p.tech === "Kafka") && o.skip.some((s) => s.startsWith("Kafka"))), at);
  }
});
test("money always brings the double-charge risk and a ledger", () => {
  for (const c of all) if (c.limits.includes("money") || c.needs.includes("billing")) {
    const o = outline(c);
    assert.ok(o.parts.some((p) => p.name === "Ledger"));
    assert.ok(o.risks.some((r) => r.risk.includes("charged twice")));
  }
});
test("fixing a slow system starts with measuring, never with a rewrite", () => {
  const o = outline({ needs: ["rescue"], stage: "live", load: "steady", limits: [] });
  assert.equal(o.milestones[0]!.name, "Find the cause");
  assert.ok(o.skip.some((s) => s.startsWith("A rewrite")));
});
