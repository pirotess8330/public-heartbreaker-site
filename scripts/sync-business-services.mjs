import {
  readFile,
  writeFile,
  readdir,
  mkdir,
  cp,
  rename,
  rm,
  lstat,
} from "node:fs/promises";
import { resolve, relative, join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const money = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
const labels = {
  shared: "Shared studio",
  private: "Private studio",
  large: "Large private studio",
};
export function recruitmentModel(feed) {
  if (
    feed?.schema !== 1 ||
    feed.currency !== "USD" ||
    typeof feed.release !== "string" ||
    !/^[-a-zA-Z0-9.]{1,80}$/.test(feed.release) ||
    !Array.isArray(feed.services) ||
    !Array.isArray(feed.groups)
  )
    throw Error("Unsupported catalog schema, currency or release.");
  const ids = new Set();
  for (const s of feed.services) {
    if (
      !s ||
      !/^[-a-z0-9]+$/.test(s.id) ||
      ids.has(s.id) ||
      typeof s.name !== "string" ||
      s.status !== "published" ||
      !["fixed", "included", "from", "quote", "percent", "reference"].includes(
        s.pricing,
      ) ||
      !(s.cents === null || (Number.isSafeInteger(s.cents) && s.cents >= 0)) ||
      typeof s.availability !== "string"
    )
      throw Error("Invalid public service row.");
    ids.add(s.id);
  }
  const eligible = (s) =>
    s &&
    s.status === "published" &&
    s.availability === "confirm" &&
    s.unit === "month" &&
    s.pricing === "fixed" &&
    Number.isSafeInteger(s.cents) &&
    s.cents > 0 &&
    s.action === "select";
  const spaces = ["shared", "private", "large"].map((id) =>
    feed.services.find((s) => s.id === id),
  );
  if (
    spaces.some(
      (s) => !eligible(s) || s.category !== "space" || !s.introductory,
    )
  )
    throw Error("Required introductory workspace row missing/unavailable.");
  const equipment = feed.services.filter(
      (s) => s.category === "gear" && s.id !== "setup" && eligible(s),
    ),
    setup = feed.services.find((s) => s.id === "setup");
  if (
    !equipment.length ||
    !eligible(setup) ||
    setup.category !== "gear" ||
    !Number.isSafeInteger(feed.policies?.equipment?.capCents) ||
    feed.policies.equipment.capCents <= 0 ||
    !Number.isSafeInteger(feed.policies.equipment.maxEach) ||
    feed.policies.equipment.maxEach < 1 ||
    !Number.isSafeInteger(feed.policies?.ordinaryCommissionBps) ||
    feed.policies.ordinaryCommissionBps < 0 ||
    feed.policies.ordinaryCommissionBps > 10000
  )
    throw Error("Required equipment or commission policy missing.");
  return {
    release: feed.release,
    spaces,
    selected: spaces.find((s) => s.id === "private") || spaces[0],
    minimum: Math.min(...spaces.map((s) => s.cents)),
    equipmentMinimum: Math.min(...equipment.map((s) => s.cents)),
    setup: setup.cents,
    cap: feed.policies.equipment.capCents,
    maxEach: feed.policies.equipment.maxEach,
    commission: feed.policies.ordinaryCommissionBps,
  };
}
function block(html, key, value) {
  const expression = new RegExp(
    "<!-- bm:" + key + " -->[\\s\\S]*?<!-- /bm:" + key + " -->",
    "g",
  );
  let count = 0;
  html = html.replace(expression, () => {
    count++;
    return "<!-- bm:" + key + " -->" + value + "<!-- /bm:" + key + " -->";
  });
  if (!count) throw Error("Missing maintained content region: " + key);
  return html;
}
const servicesLink = (builder = "/business-services/build/") =>
  '<p class="bm-service-links"><a href="/business-services/">Business services</a><a data-bm-builder href="' +
  escape(builder) +
  '">Build your package</a></p>';
export function renderRecruitment(html, model, home = false) {
  const verified = Boolean(model),
    commission = verified
      ? model.commission === 0
        ? "zero"
        : model.commission / 100 + "%"
      : null;
  if (home)
    return block(
      html,
      "home-promo",
      verified
        ? "<p>Shared and private workspaces for independent professionals in Spokane, with introductory rates from " +
            money(model.minimum) +
            " a month. Flat rent, " +
            commission +
            " commission on ordinary independent business activity, and optional equipment packages.</p>" +
            servicesLink()
        : '<p>Shared and private workspaces for independent professionals in Spokane. <a href="/hiring/#inquiry">Contact us for current rates and availability.</a></p>',
    );
  const revenue = Number(
      html.match(/id="monthly-revenue"[^>]*value="([^"]+)"/)?.[1],
    ),
    percent = Number(
      html.match(/id="commission-rate"[^>]*value="([^"]+)"/)?.[1],
    );
  if (!Number.isFinite(revenue) || !Number.isFinite(percent))
    throw Error("Existing calculator example inputs are missing.");
  const selected = model?.selected,
    price = verified ? money(selected.cents) : "",
    builder = verified
      ? "/business-services/build/#v=" +
        encodeURIComponent(model.release) +
        "&items=" +
        encodeURIComponent(selected.id)
      : "/hiring/#inquiry";
  const sections = {
    "workspace-cards": verified
      ? '<div class="rental-grid">' +
        model.spaces
          .map(
            (s) =>
              '<article class="rental-card"><h3>' +
              escape(s.name) +
              '</h3><p class="rental-price"><strong>' +
              money(s.cents) +
              "</strong> / month</p><p>" +
              escape(s.description) +
              "</p></article>",
          )
          .join("") +
        "</div>"
      : "<p>Contact us for current workspace rates and availability.</p>",
    equipment: verified
      ? "<p>Individual equipment rentals are available from <strong>" +
        money(model.equipmentMinimum) +
        "/month</strong>, or choose a complete equipment package for <strong>" +
        money(model.setup) +
        "/month</strong>. The standard equipment cap is " +
        money(model.cap) +
        "/month for up to " +
        model.maxEach +
        " of each eligible item, subject to availability.</p>"
      : "<p>Contact us about optional equipment availability and current rates.</p>",
    "workspace-radios": verified
      ? '<fieldset class="rental-studios"><legend>Choose your studio</legend>' +
        model.spaces
          .map(
            (s) =>
              '<label><input type="radio" name="studio-rent" data-service-id="' +
              escape(s.id) +
              '" value="' +
              s.cents / 100 +
              '"' +
              (s.id === selected.id ? " checked" : "") +
              "> " +
              escape(labels[s.id] || s.name) +
              " · " +
              money(s.cents) +
              "/month</label>",
          )
          .join("") +
        "</fieldset>"
      : '<fieldset class="rental-studios" disabled><legend>Choose your studio</legend><p>Contact us for current rates.</p></fieldset>',
    "calculator-example": verified
      ? "<noscript><p>Enable JavaScript to enter your own numbers. This example uses " +
        money(revenue * 100) +
        " in monthly gross business revenue, " +
        percent +
        "% commission, and the " +
        price +
        " " +
        escape(labels[selected.id].toLowerCase()) +
        ".</p></noscript>"
      : "<noscript><p>Contact us for current rates. Applications and private tours remain available.</p></noscript>",
    "calculator-links": verified
      ? servicesLink(builder)
      : '<p><a href="/hiring/#inquiry">Ask about rates or request a private tour</a></p>',
    "faq-rates": verified
      ? "<p>Current introductory monthly rent is " +
        model.spaces
          .map((s) => money(s.cents) + " for a " + escape(s.name.toLowerCase()))
          .join(", ") +
        ". Your individual rental agreement governs any future adjustments.</p>"
      : "<p>Contact us for current introductory rates. Your individual rental agreement governs future adjustments.</p>",
    "faq-equipment": verified
      ? "<p>Yes. You can also ask about optional furnishings and equipment packages. Individual items start at " +
        money(model.equipmentMinimum) +
        "/month, and the complete package is " +
        money(model.setup) +
        "/month. Equipment is subject to availability and compatibility.</p>"
      : "<p>Yes. Ask about current optional equipment rates, availability and compatibility.</p>",
    "faq-commission": verified
      ? "<p>The studio charges flat monthly rent and " +
        commission +
        " commission on ordinary independent business activity. Separate voluntary Heartbreaker-produced commercial events have their own terms. You set your own prices and schedule.</p>"
      : "<p>Ask us about the current rental and ordinary business commission terms.</p>",
    "faq-break-even": verified
      ? "<p>Flat rent costs less when your monthly gross business revenue multiplied by your commission rate exceeds the monthly rent. At a " +
        percent +
        "% split, the " +
        price +
        " " +
        escape(labels[selected.id].toLowerCase()) +
        " breaks even at " +
        money(Math.round((selected.cents * 100) / percent)) +
        " in monthly gross business revenue.</p>"
      : "<p>Once current rent is confirmed, compare monthly revenue multiplied by your commission percentage with that rent.</p>",
  };
  for (const [key, value] of Object.entries(sections))
    html = block(html, key, value);
  if (html.includes("<!-- bm:event-terms -->"))
    html = block(
      html,
      "event-terms",
      verified
        ? "<p>Current introductory rates, flat monthly rent, " +
            commission +
            " commission on ordinary independent business activity, and free parking. Bring your own clients and set your own prices and schedule.</p>"
        : "<p>Contact us for current rates and availability. Bring your own clients and set your own prices and schedule.</p>",
    );
  if (html.includes("<!-- bm:rates-links -->"))
    html = block(html, "rates-links", verified ? servicesLink() : "");
  if (html.includes("<!-- bm:hero -->"))
    html = block(
      html,
      "hero",
      verified
        ? "<p>Rent a private or shared workspace at current introductory rates from " +
            money(model.minimum) +
            " a month. Run your own business, serve your own clients, and set your own hours and prices. Heartbreaker charges flat rent and " +
            commission +
            " commission on ordinary independent business activity.</p>"
        : "<p>Run your own business in a shared or private workspace. Contact us for current introductory rates and availability.</p>",
    );
  if (html.includes("<!-- bm:inquiry-options -->"))
    html = block(
      html,
      "inquiry-options",
      '<select name="Preferred rental option"><option>Help me choose</option>' +
        (verified
          ? model.spaces
              .map(
                (s) =>
                  "<option>" +
                  escape(labels[s.id]) +
                  " · " +
                  money(s.cents) +
                  "/month</option>",
              )
              .join("")
          : "") +
        "</select>",
    );
  html = html.replace(
    /<meta data-bm-meta ([^>]+)>/g,
    (_, attrs) =>
      "<meta data-bm-meta " +
      attrs.replace(
        /content="[^"]*"/,
        'content="' +
          escape(
            verified
              ? "Shared and private studio rentals in Spokane from " +
                  money(model.minimum) +
                  "/month. Creative and professional workspaces with optional equipment packages."
              : "Independent shared and private workspaces in Spokane. Contact Heartbreaker for current rates and availability.",
          ) +
          '"',
      ) +
      ">",
  );
  html = html.replace(
    /data-bm-state="[^"]*" data-bm-release="[^"]*"/,
    'data-bm-state="' +
      (verified ? "verified" : "unavailable") +
      '" data-bm-release="' +
      escape(model?.release || "") +
      '"',
  );
  const monthly = verified ? (revenue * percent) / 100 : null,
    difference = verified ? monthly - selected.cents / 100 : null;
  const values = verified
    ? {
        "annual-difference": money(Math.round(Math.abs(difference) * 12 * 100)),
        "difference-label":
          difference > 0
            ? "estimated annual savings with flat rent"
            : difference < 0
              ? "more per year with flat rent"
              : "annual cost difference",
        "monthly-commission": money(Math.round(monthly * 100)),
        "monthly-rent": price,
        "monthly-difference": money(Math.round(Math.abs(difference) * 100)),
        "monthly-difference-label":
          difference > 0
            ? "Potential monthly savings"
            : difference < 0
              ? "Extra monthly cost"
              : "Monthly cost difference",
        "break-even": percent
          ? "Break-even revenue is about " +
            money(Math.round((selected.cents * 100) / percent)) +
            " per month."
          : "At 0% commission, flat rent adds a fixed cost.",
      }
    : Object.fromEntries(
        [
          "annual-difference",
          "difference-label",
          "monthly-commission",
          "monthly-rent",
          "monthly-difference",
          "monthly-difference-label",
          "break-even",
        ].map((k) => [
          k,
          k === "annual-difference" ? "Contact us for current rates" : "",
        ]),
      );
  for (const [id, value] of Object.entries(values))
    html = html.replace(
      new RegExp('(id="' + id + '"[^>]*>)[^<]*'),
      (_, open) => open + escape(value),
    );
  html = html.replace(
    /(calculator\.js\?v=)[^"<>]+/g,
    "$1catalog-" + (model?.release || "unavailable"),
  );
  return html;
}
async function files(root) {
  const out = [];
  for (const d of await readdir(root, { withFileTypes: true })) {
    const path = join(root, d.name);
    if (d.isSymbolicLink())
      throw Error("Symlinks are not public release files.");
    if (d.isDirectory()) out.push(...(await files(path)));
    else out.push(path);
  }
  return out;
}
export async function sync({
  root = resolve("."),
  from = null,
  check = false,
  contactOnly = false,
  sourceRevision = null,
  sourceVersion = null,
} = {}) {
  root = resolve(root);
  const source = from ? resolve(from) : join(root, "business-services");
  let previous;
  try {
    previous = JSON.parse(
      await readFile(join(root, "docs/business-services-release.json"), "utf8"),
    );
  } catch {}
  if (
    from &&
    !contactOnly &&
    (!/^[a-f0-9]{40}$/.test(sourceRevision || "") ||
      !/^\d+\.\d+\.\d+$/.test(sourceVersion || ""))
  )
    throw Error(
      "A verified source revision and version are required for a complete release update.",
    );
  let feed, model;
  if (!contactOnly) {
    feed = JSON.parse(
      await readFile(join(source, "data/catalog.json"), "utf8"),
    );
    model = recruitmentModel(feed);
    for (const p of ["index.html", "build/index.html", "NOTICE.txt"])
      await lstat(join(source, p));
  }
  if (!from && !contactOnly) {
    if (!previous || previous.release !== feed.release)
      throw Error(
        "Use a complete verified release update, not an isolated catalog change.",
      );
    for (const [file, hash] of Object.entries(previous.files)) {
      const actual = createHash("sha256")
        .update(await readFile(join(source, file)))
        .digest("hex");
      if (actual !== hash)
        throw Error("Generated release file changed: " + file);
    }
  }
  const updates = new Map();
  for (const p of [
    "index.html",
    "hiring/index.html",
    "events/studio-open-house/index.html",
  ]) {
    const name = join(root, p),
      old = await readFile(name, "utf8");
    updates.set(name, renderRecruitment(old, model, p === "index.html"));
  }
  if (!contactOnly) {
    const list = await files(source);
    const manifest = {
      product: "Heartbreaker Business Manager",
      version: sourceVersion || previous.version,
      sourceRevision: sourceRevision || previous.sourceRevision,
      release: feed.release,
      files: Object.fromEntries(
        await Promise.all(
          list.map(async (p) => [
            relative(source, p).replaceAll("\\", "/"),
            createHash("sha256")
              .update(await readFile(p))
              .digest("hex"),
          ]),
        ),
      ),
    };
    updates.set(
      join(root, "docs/business-services-release.json"),
      JSON.stringify(manifest, null, 2) + "\n",
    );
  }
  if (check) {
    for (const [p, value] of updates)
      if ((await readFile(p, "utf8")) !== value)
        throw Error(
          "Stale generated recruitment content or release manifest: " +
            relative(root, p),
        );
    return { release: model?.release || null, checked: true };
  }
  if (from && !contactOnly) {
    const staged = join(root, ".business-services-stage"),
      prior = join(root, ".business-services-prior");
    await rm(staged, { recursive: true, force: true });
    await cp(source, staged, { recursive: true });
    let moved = false;
    try {
      await rename(join(root, "business-services"), prior);
      moved = true;
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    try {
      await rename(staged, join(root, "business-services"));
    } catch (e) {
      if (moved) await rename(prior, join(root, "business-services"));
      throw e;
    }
    await rm(prior, { recursive: true, force: true });
  }
  for (const [p, value] of updates) {
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p + ".next", value);
    await rename(p + ".next", p);
  }
  return {
    release: model?.release || null,
    updated: updates.size,
    contactOnly,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const args = process.argv.slice(2),
    value = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  try {
    console.log(
      JSON.stringify(
        await sync({
          root: value("--site-root") || ".",
          from: value("--from"),
          check: args.includes("--check"),
          contactOnly: args.includes("--contact-only"),
          sourceRevision: value("--source-revision"),
          sourceVersion: value("--source-version"),
        }),
      ),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
