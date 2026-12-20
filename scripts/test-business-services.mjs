import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  recruitmentModel,
  renderRecruitment,
  sync,
} from "./sync-business-services.mjs";
const feed = JSON.parse(
    await readFile("business-services/data/catalog.json", "utf8"),
  ),
  base = await readFile("hiring/index.html", "utf8");
assert.throws(() => recruitmentModel({ ...feed, schema: 999 }));
for (const change of [
  (f) =>
    f.services.splice(
      f.services.findIndex((s) => s.id === "private"),
      1,
    ),
  (f) => (f.services.find((s) => s.id === "shared").cents = null),
  (f) =>
    (f.services.find((s) => s.id === "large").availability = "unavailable"),
]) {
  const f = structuredClone(feed);
  change(f);
  assert.throws(() => recruitmentModel(f));
}
const revised = structuredClone(feed);
revised.services.find((s) => s.id === "private").cents = 123450;
revised.services.find((s) => s.id === "shared").cents = 55100;
revised.services.find((s) => s.id === "large").cents = 177700;
revised.services.find((s) => s.id === "chair").cents = 600;
revised.policies.equipment.capCents = 17000;
const html = renderRecruitment(base, recruitmentModel(revised));
assert.ok(!html.includes("$700"));
assert.ok(!html.includes("$500"));
assert.ok(html.includes("$1,234.50"));
assert.ok(html.includes("$551/month"));
assert.ok(html.includes("$6/month"));
assert.ok(html.includes("$170/month"));
assert.ok(html.includes('id="monthly-rent">$1,234.50'));
assert.ok(html.includes('value="1234.5" checked'));
const escaped = structuredClone(feed);
escaped.services.find((s) => s.id === "shared").name =
  "<img src=x onerror=alert(1)>";
const safe = renderRecruitment(base, recruitmentModel(escaped));
assert.ok(safe.includes("&lt;img"));
assert.ok(!safe.includes("<img src=x"));
const contact = renderRecruitment(base, null);
for (const price of [
  "$500",
  "$700",
  "$850",
  "$10/month",
  "$150/month",
  "$16,800",
])
  assert.ok(!contact.includes(price), price);
assert.ok(contact.includes('id="inquiry"'));
assert.ok(contact.includes("/hiring/?tour=1#inquiry"));
assert.ok(contact.includes('data-bm-state="unavailable"'));
const root = await mkdtemp(join(tmpdir(), "hb-integration-"));
try {
  for (const file of [
    "index.html",
    "hiring/index.html",
    "events/studio-open-house/index.html",
  ]) {
    await mkdir(join(root, file, ".."), { recursive: true });
    await writeFile(join(root, file), await readFile(file));
  }
  const bad = join(root, "invalid-release");
  await mkdir(join(bad, "data"), { recursive: true });
  await writeFile(join(bad, "data/catalog.json"), "{broken");
  const prior = await readFile(join(root, "hiring/index.html"), "utf8");
  await assert.rejects(
    sync({
      root,
      from: bad,
      sourceRevision: "3fc982b78f534e1e6f8fba30186069816a3c72fa",
      sourceVersion: "0.1.1",
    }),
  );
  assert.equal(await readFile(join(root, "hiring/index.html"), "utf8"), prior);
  await sync({ root, contactOnly: true });
  assert.ok(
    !(await readFile(join(root, "hiring/index.html"), "utf8")).includes("$700"),
  );
  assert.ok(
    (await readFile(join(root, "index.html"), "utf8")).includes(
      "Contact us for current rates",
    ),
  );
} finally {
  await rm(root, { recursive: true, force: true });
}
await sync({ check: true });
console.log(
  "PASS schema/null/unavailable-row rejection, changed-price propagation, cents accuracy, HTML escaping, last-verified preservation, contact-only fallback and release byte integrity.",
);
