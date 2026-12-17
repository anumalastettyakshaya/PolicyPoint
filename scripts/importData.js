// Usage: node scripts/importData.js [path-to-organiser-data-folder]   (default: $OFFICIAL_DATA_DIR or ./data, the same folder A's seed script uses)
// Converts the organiser CSV/JSON pack into normalised JSON files in src/data/.
// Source rows are preserved (original product IDs, rider IDs, rates). Nothing is invented.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] ?? process.env.OFFICIAL_DATA_DIR ?? path.join(here, '..', 'data'));
const out = path.resolve(here, '..', 'src', 'data');
fs.mkdirSync(out, { recursive: true });

function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const readCsv = f => parseCsv(fs.readFileSync(path.join(src, f), 'utf8'));
const num = v => (v === '' || v == null ? null : Number(v));
const list = v => (v ? v.split(';').map(s => s.trim()).filter(Boolean) : []);
const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data));

// products (already real JSON in the pack)
const products = JSON.parse(fs.readFileSync(path.join(src, 'products.json'), 'utf8'));
write('products.json', products);

// riders
const riders = readCsv('riders.csv').map(r => {
  const o = { ...r };
  for (const k of Object.keys(o)) {
    if (/^(min_|max_|rate_entry_age_|smoker_multiplier)/.test(k)) o[k] = num(o[k]);
  }
  o.available_on_product_ids = list(r.available_on_product_ids);
  return o;
});
write('riders.json', riders);

// premium rates -> nested lookup: rates[product][option][entryAge][gender][smoker][term] = rate
const rateRows = readCsv('premium_rates.csv');
const rates = {}; let n = 0;
for (const r of rateRows) {
  const age = r.entry_age, term = Number(r.policy_term_years), ppt = Number(r.premium_paying_term_years);
  const expectPpt = r.premium_payment_option === 'regular' ? term
    : r.premium_payment_option === 'single' ? 1 : Number(r.premium_payment_option.split('_')[1]);
  if (ppt !== expectPpt) throw new Error('Unexpected premium_paying_term_years: ' + JSON.stringify(r));
  const node = ((((rates[r.product_id] ??= {})[r.premium_payment_option] ??= {})[age] ??= {})[r.gender] ??= {});
  (node[r.smoker_status] ??= {})[term] = Number(r.rate_per_1000_sa_inr);
  n++;
}
write('premiumRates.json', rates);

// ULIP funds + mortality
const funds = readCsv('ulip_funds.csv').map(f => {
  const o = { ...f };
  for (const k of Object.keys(o)) if (/_pct_|fmc/.test(k)) o[k] = num(o[k]);
  o.available_on_product_ids = list(f.available_on_product_ids);
  return o;
});
write('ulipFunds.json', funds);
const mort = {}; let m = 0;
for (const r of readCsv('ulip_mortality_charges.csv')) {
  ((mort[r.gender] ??= {})[r.smoker_status] ??= {})[r.attained_age] = Number(r.annual_rate_per_1000_sum_at_risk_inr); m++;
}
write('ulipMortality.json', mort);

// customers (nested JSON includes goals) + assumptions (flat values)
const customers = JSON.parse(fs.readFileSync(path.join(src, 'customer_profiles.json'), 'utf8'));
write('customers.json', customers);
const goalsCsv = readCsv('customer_goals.csv');
const assumptions = Object.fromEntries(Object.entries(
  JSON.parse(fs.readFileSync(path.join(src, 'reference_assumptions.json'), 'utf8')).assumptions)
  .map(([k, v]) => [k, v.value]));
write('assumptions.json', assumptions);

const goalCount = customers.reduce((s, c) => s + (c.goals?.length ?? 0), 0);
const summary = { products: products.length, riders: riders.length, rateRows: n, ulipFunds: funds.length,
  mortalityRows: m, customers: customers.length, goalsInProfiles: goalCount, goalsInCsv: goalsCsv.length };
console.log(summary);
const expect = { products: 14, riders: 5, rateRows: 39588, ulipFunds: 4, mortalityRows: 328, customers: 200, goalsInProfiles: 371, goalsInCsv: 371 };
for (const [k, v] of Object.entries(expect)) if (summary[k] !== v) throw new Error(`Count mismatch for ${k}: ${summary[k]} != ${v}`);
console.log('All dataset counts match the organiser README.');
