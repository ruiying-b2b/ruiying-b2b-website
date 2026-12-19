// Copy override pass that runs right after `node build.mjs`.
//
// Why this file exists
// --------------------
// The 2026-12 positioning copy (homepage title / H1 / intro, "17 equipment
// lines" removal, PR30 network wording) lives inside build.mjs string literals.
// build.mjs is ~29 KB and can only be updated through the GitHub connector,
// which takes the whole file inline; one transcription drift there would
// silently alter unrelated code. This pass applies the same approved copy from
// one small, reviewable place instead.
//
// Every rule is STRICT: if a source string is missing or matches fewer times
// than expected, the build fails loudly. Stale copy can never ship silently.
//
// When build.mjs is next edited properly (e.g. adding category pages), fold
// these strings back into build.mjs and delete this script + the package.json
// build step.

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'dist';
const HOME = join(ROOT, 'index.html');

const OLD_TITLE = 'Ruiying — Commercial Equipment OEM / ODM';
const NEW_TITLE = 'Automatic Vending Machine Supplier in China | Ruiying';
const NEW_H1 = 'Automatic Vending Machines for Global Buyers';

const OLD_DESC =
  'Ruiying develops smart vending machines, commercial entertainment equipment and self-service solutions for global OEM / ODM buyers.';
const NEW_DESC =
  'Automatic vending machine supplier in China: popcorn, ice cream, coffee, cotton candy, flower, snack and phone case printing. OEM / ODM support.';

const OLD_LEAD =
  'Guangzhou-based supplier of smart vending machines, commercial entertainment equipment and self-service solutions, serving OEM / ODM buyers in the United States, Europe, Mexico and the Middle East.';
const NEW_LEAD =
  'Guangzhou Ruiying Electronic Equipment Co., Ltd. is a China-based supplier of automatic vending machines and self-service commercial equipment, working with distributors, vending operators and project buyers worldwide.';

const OLD_INTRO =
  'Ruiying supports equipment sourcing and OEM / ODM cooperation across 17 equipment lines, from popcorn and ice cream vending machines to VR rides, claw machines and self-service kiosks. Every unit is configured for the destination market — 110V / 220V, local payment terminals and CE documentation where required.';
const NEW_INTRO =
  'Our range covers popcorn, ice cream, coffee, cotton candy, flower, snack and drink, perfume and phone case printing vending machines, plus commercial entertainment equipment such as claw machines and VR rides. Every unit can be configured for the destination market: 110V / 220V power, local payment terminals, interface language and branding. OEM / ODM customization, product documentation and export coordination are handled per project.';

// scope: 'home' = dist/index.html only, 'all' = every generated .html file
// expect: exact number of replacements across the whole build
const RULES = [
  {
    label: 'homepage H1',
    // Handled before the title swap: the old string is shared by <title>,
    // og:title and <h1>.
    pattern: /<h1([^>]*)>Ruiying — Commercial Equipment OEM \/ ODM<\/h1>/g,
    replace: `<h1$1>${NEW_H1}</h1>`,
    scope: 'home',
    expect: 1,
  },
  {
    label: 'homepage title (title + og:title)',
    find: OLD_TITLE,
    replace: NEW_TITLE,
    scope: 'home',
    expect: 2,
  },
  {
    label: 'homepage meta description',
    find: OLD_DESC,
    replace: NEW_DESC,
    scope: 'home',
    expect: 1,
  },
  {
    label: 'homepage lead paragraph',
    find: OLD_LEAD,
    replace: NEW_LEAD,
    scope: 'home',
    expect: 1,
  },
  {
    label: 'homepage intro paragraph',
    find: OLD_INTRO,
    replace: NEW_INTRO,
    scope: 'home',
    expect: 1,
  },
  {
    label: 'products route: drop hardcoded count (description + lead)',
    find: '17 vending, entertainment and self-service equipment lines for OEM / ODM buyers, from popcorn machines to VR rides.',
    replace:
      'Vending, entertainment and self-service equipment lines for OEM / ODM buyers, from popcorn machines to VR rides.',
    scope: 'all',
    expect: 2,
  },
  {
    label: 'about route: drop hardcoded count',
    find: 'Ruiying covers 17 equipment lines across vending, food and treat equipment and commercial entertainment.',
    replace: 'Ruiying covers vending, food and treat equipment and commercial entertainment.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'about route: neutral positioning sentence',
    find: 'We work as an engineering and sourcing partner rather than a pure reseller: equipment is specified for the destination market, adapted for local payment and power standards, and documented for import clearance.',
    replace:
      'Equipment is specified for the destination market, adapted for local payment and power standards, and documented for import clearance.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'PR30: remove the self-contradictory network claim',
    find: 'No network required; comes with a 4G module.',
    replace: 'Standalone operation; 4G module included for remote monitoring.',
    scope: 'all',
    expect: 4,
  },
  // ---- Visible copy inside the React bundle (dist/assets/index-*.js) ----
  // The prerendered HTML is only what crawlers read; a browser replaces it with
  // the React render. These literals carry the same positioning rules.
  {
    label: 'hero eyebrow label',
    find: 'RUIYING · OEM / ODM · CHINA SUPPLY CHAIN',
    replace: 'RUIYING · AUTOMATIC VENDING MACHINES · GUANGZHOU',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'hero H1 line 1',
    find: 'Commercial equipment,',
    replace: 'Automatic Vending Machines',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'hero H1 line 2',
    find: 'built for real business.',
    replace: 'for Global Buyers',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'hero paragraph',
    find: 'Ruiying develops smart vending machines and commercial entertainment equipment for global buyers — from product definition and engineering to production delivery.',
    replace:
      'Ruiying supplies automatic vending machines and self-service commercial equipment to distributors, vending operators and project buyers worldwide.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'strengths card title (was "Manufacturing coordination")',
    find: 'Manufacturing coordination',
    replace: 'Configured for your market',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'strengths card body',
    find: 'Clear milestones connect sampling, validation and volume production.',
    replace:
      'Voltage, payment terminal, interface language and branding are set for your destination market.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'supply-chain sentence on home',
    find: 'For buyers across the United States, Europe, Mexico and the Middle East, we bring supply-chain capability into product definition from day one.',
    replace:
      'For buyers across the United States, Europe, Mexico and the Middle East, every project starts with the destination market in mind.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'engineering and manufacturing capability (2 places)',
    find: 'Ruiying engineering and manufacturing capability',
    replace: 'Ruiying equipment and customization capability',
    scope: 'all',
    expect: 2,
  },
  {
    label: 'section eyebrow "Connecting product and supply chain"',
    find: 'Connecting product and supply chain',
    replace: 'Connecting product and market',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'supply-chain headline',
    find: 'Turn China supply-chain efficiency into your product advantage.',
    replace: 'Build the machine your market actually needs.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'about page: China OEM / ODM manufacturing paragraph',
    find: 'For commercial customers looking for China OEM / ODM manufacturing, we coordinate product concept, industrial design and manufacturing delivery. Our product directions include food and treat equipment, smart vending machines, phone case printers, claw machines and VR simulation equipment.',
    replace:
      'For commercial buyers looking for OEM / ODM supply, we handle product concept, industrial design, customization and delivery. Our product directions include food and treat equipment, smart vending machines, phone case printers, claw machines and VR simulation equipment.',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'contact block label (says "Factory address", company is a supplier)',
    find: 'Factory address',
    replace: 'Address',
    scope: 'all',
    expect: 1,
  },
  {
    label: 'PR30: hand-written meta description (build truncation left it mid-sentence)',
    pattern: /<meta (name|property)="(description|og:description)" content="Popcorn Vending Machine PR30[^"]*"/g,
    replace: (_m, attr, name) =>
      `<meta ${attr}="${name}" content="Popcorn vending machine PR30: 220V / 110V, 2000W, 230kg, 4kg corn, 100 cups, coin / card / QR payment. OEM / ODM available from Ruiying."`,
    scope: 'all',
    expect: 2,
  },
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.html') || entry.endsWith('.js')) out.push(full);
  }
  return out;
}

const files = walk(ROOT);

for (const rule of RULES) {
  const targets = rule.scope === 'home' ? [HOME] : files;
  let hits = 0;

  for (const file of targets) {
    const before = readFileSync(file, 'utf8');
    const after = rule.pattern
      ? before.replace(rule.pattern, rule.replace)
      : before.split(rule.find).join(rule.replace);
    if (after === before) continue;
    hits += rule.pattern
      ? (before.match(rule.pattern) || []).length
      : before.split(rule.find).length - 1;
    writeFileSync(file, after);
  }

  const ok = hits === rule.expect;
  console.log(`${ok ? '✓' : '✗'} ${rule.label}: ${hits} 处（预期 ${rule.expect}）`);
  if (!ok) {
    console.error('✗ 文案覆盖失败：build.mjs 的输出与预期不再匹配，已中止构建');
    process.exit(1);
  }
}

console.log('✓ 文案覆盖完成');
