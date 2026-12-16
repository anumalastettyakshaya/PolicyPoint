import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { getServerSupabaseAdmin } from '../../src/lib/supabaseClient.js';

dotenv.config();

const DATA_DIR = process.env.OFFICIAL_DATA_DIR || './data';

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function readCsv(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n').trim();
  const lines = content.split('\n');
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] === '' ? null : values[idx];
    });
    return row;
  });
}

async function seedOfficialData() {
  const supabase = getServerSupabaseAdmin();

  const productsPath = path.join(DATA_DIR, 'products.json');
  if (fs.existsSync(productsPath)) {
    const productsRaw = JSON.parse(fs.readFileSync(productsPath, 'utf-8'));
    const products = Array.isArray(productsRaw) ? productsRaw : productsRaw.products || [];
    const { error } = await supabase.from('products').upsert(products, { onConflict: 'product_id' });
    if (error) throw new Error(`Products seed failed: ${error.message}`);
    console.log(`Seeded ${products.length} official products.`);
  }

  const advisorsPath = path.join(DATA_DIR, 'advisors.csv');
  if (fs.existsSync(advisorsPath)) {
    const rows = readCsv(advisorsPath).map((r) => ({
      advisor_id: r.advisor_id,
      advisor_name: r.advisor_name,
      languages: r.languages ? r.languages.split(';').map((s) => s.trim()) : [],
      specialisations: r.specialisations ? r.specialisations.split(';').map((s) => s.trim()) : [],
      consultation_modes: r.consultation_modes ? r.consultation_modes.split(';').map((s) => s.trim()) : [],
      years_experience: Number(r.years_experience || 0),
      rating: Number(r.rating || 0),
      review_count: Number(r.review_count || 0),
      working_days: r.working_days,
      shift_start: r.shift_start,
      shift_end: r.shift_end,
      lunch_break: r.lunch_break,
      email: r.email,
    }));
    const { error } = await supabase.from('advisors').upsert(rows, { onConflict: 'advisor_id' });
    if (error) throw new Error(`Advisors seed failed: ${error.message}`);
    console.log(`Seeded ${rows.length} official advisors.`);
  }

  const slotsPath = path.join(DATA_DIR, 'advisor_slots.csv');
  if (fs.existsSync(slotsPath)) {
    const rows = readCsv(slotsPath).map((r) => ({
      slot_id: r.slot_id,
      advisor_id: r.advisor_id,
      slot_start: r.slot_start,
      slot_end: r.slot_end,
      status: r.status || 'available',
    }));
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      const { error } = await supabase.from('advisor_slots').upsert(chunk, { onConflict: 'slot_id' });
      if (error) throw new Error(`Slots seed failed at batch ${i}: ${error.message}`);
    }
    console.log(`Seeded ${rows.length} official advisor slots.`);
  }
}

seedOfficialData()
  .then(() => console.log('Official BFSI-02 database seed completed successfully.'))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
