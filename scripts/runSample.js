// Usage: node scripts/runSample.js [CUS-xxxx]   - prints a readable assessment for one organiser profile.
import { runAssessment, customers } from '../src/engine/index.js';
const id = process.argv[2] ?? customers[0].profile_id;
const c = customers.find(x => x.profile_id === id);
if (!c) { console.error('Unknown profile id', id); process.exit(1); }
const r = runAssessment(c), inr = x => '₹' + Math.round(x).toLocaleString('en-IN');
console.log(`${c.full_name} (${c.profile_id}) age ${c.age}, income ${inr(c.annual_income_inr)}, budget ${inr(c.preferences.monthly_premium_budget_inr)}/month\n`);
for (const row of r.chart.cover_comparison) console.log(row.label.padEnd(28), inr(row.value));
console.log('\nNeeds breakdown:'); for (const b of r.chart.needs_breakdown) console.log('  ', b.label.padEnd(34), inr(b.value));
console.log('\nShortlist:');
for (const k of r.products.shortlist) console.log(`  #${k.rank} ${k.product_name} (${k.product_type}) score ${k.score} | cover ${inr(k.sum_assured)} | ${k.policy_term_years}y ${k.payment_option} | ~${inr(k.monthly_premium ?? 0)}/month`);
if (r.products.message) console.log('  ' + r.products.message);
