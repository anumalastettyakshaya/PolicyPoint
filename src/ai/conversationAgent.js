const WORD_NUMBERS = new Map([
  ['zero', 0], ['none', 0], ['no', 0], ['nil', 0],
  ['one', 1], ['single', 1], ['a', 1],
  ['two', 2], ['both', 2], ['couple', 2],
  ['three', 3], ['four', 4], ['five', 5], ['six', 6],
  ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10],
  ['eleven', 11], ['twelve', 12], ['fifteen', 15],
  ['twenty', 20], ['twenty five', 25], ['twenty-five', 25],
  ['thirty', 30], ['thirty five', 35], ['thirty-five', 35],
  ['forty', 40], ['forty five', 45], ['forty-five', 45], ['fifty', 50],
]);

export const ASSESSMENT_REQUIRED_FIELDS = Object.freeze([
  { key: 'age', label: 'Age', type: 'number' },
  { key: 'gender', label: 'Gender (Male / Female)', type: 'string' },
  { key: 'isSmokerConfirmed', label: 'Tobacco / smoking status', type: 'boolean' },
  { key: 'annualIncome', label: 'Annual income', type: 'number' },
  { key: 'monthlyExpenses', label: 'Monthly household expenses', type: 'number' },
  { key: 'dependants', label: 'Number of dependants', type: 'number' },
]);

export const ASSESSMENT_OPTIONAL_FINANCIAL_FIELDS = Object.freeze([
  { key: 'existingCover', label: 'Existing life insurance cover' },
  { key: 'outstandingLoans', label: 'Outstanding loans' },
  { key: 'usableSavings', label: 'Usable savings & investments' },
  { key: 'affordableMonthlyPremium', label: 'Comfortable monthly premium budget' },
  { key: 'desiredTenure', label: 'Preferred policy term (years)' },
]);

function escapeRegex(text) {
  return String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatInrPlain(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function parseIndianAmount(rawText) {
  if (rawText == null) return null;
  const cleaned = String(rawText)
    .toLowerCase()
    .replace(/₹|rs\.?|inr/g, ' ')
    .replace(/,/g, '')
    .trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  const unit = (match[2] ?? '').toLowerCase();
  if (unit.startsWith('cr')) return Math.round(value * 10000000);
  if (unit.startsWith('l')) return Math.round(value * 100000);
  if (unit === 'k' || unit.startsWith('thousand')) return Math.round(value * 1000);
  return Math.round(value);
}

function parseSmallCount(rawText) {
  const normalized = String(rawText ?? '').toLowerCase().trim();
  const digit = normalized.match(/\b(\d{1,2})\b/);
  if (digit) return Number(digit[1]);
  for (const [word, value] of WORD_NUMBERS.entries()) {
    if (new RegExp(`\\b${escapeRegex(word)}\\b`, 'i').test(normalized)) {
      return value;
    }
  }
  return null;
}

function detectPendingAssessmentSlot(history = []) {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const turn = history[i];
    if (turn?.role !== 'assistant') continue;
    if (turn.mode && turn.mode !== 'assessment-assistant') return null;
    const text = String(turn.text ?? '').toLowerCase();
    if (/should i run the calculation|ready to calculate|ready to run your calculation|calculate your results|whenever you are ready/i.test(text)) {
      return 'confirm_calculate';
    }
    if (/\bgender\b|\bmale or female\b/i.test(text)) return 'gender';
    if (/\bsmok(e|er|ing)\b|\btobacco\b/i.test(text)) return 'isSmoker';
    if (/\bhow old\b|\byour age\b/i.test(text)) return 'age';
    if (/\bannual income\b|\byearly income\b|\bhow much do you earn\b/i.test(text)) return 'annualIncome';
    if (/\bmonthly (?:household )?expenses\b|\bspend (?:each|per) month\b/i.test(text)) return 'monthlyExpenses';
    if (/\bdependant|\bdependent\b|\brely on your income\b/i.test(text)) return 'dependants';
    if (/\bexisting (?:life )?cover\b|\bcurrent insurance\b/i.test(text)) return 'existingCover';
    if (/\boutstanding loans?\b|\bany loans?\b|\bdebt\b/i.test(text)) return 'outstandingLoans';
    if (/\busable savings\b|\bsavings and investments\b/i.test(text)) return 'usableSavings';
    if (/\bmonthly (?:premium )?budget\b|\bafford per month\b|\baffordable monthly premium\b/i.test(text)) return 'affordableMonthlyPremium';
    if (/\bpolicy term\b|\bdesired tenure\b|\bhow many years\b/i.test(text)) return 'desiredTenure';
    if (/\bfuture life goal\b|\bmajor goal\b|\btarget year\b/i.test(text)) return 'goals';
    break;
  }
  return null;
}

export function extractAssessmentFieldsFromText(text, currentForm = {}, history = []) {
  const input = String(text ?? '').trim();
  if (!input) return { updates: {}, goalUpdates: [], fieldsMentioned: [] };

  const updates = {};
  const fieldsMentioned = [];
  const goalUpdates = [];
  const pendingSlot = detectPendingAssessmentSlot(history);
  const lower = input.toLowerCase();

  const record = (key, value, label) => {
    updates[key] = value;
    fieldsMentioned.push({ key, value, label });
  };

  // 1. Age
  const ageMatch = input.match(/\b(?:i\s*(?:am|'m)|my\s+age\s+is|age(?:\s*(?:is|to|=|:))?)\s*(\d{2})\b/i)
    || input.match(/\b(\d{2})\s*(?:years?|yrs?)\s*old\b/i);
  if (ageMatch) {
    const parsedAge = Number(ageMatch[1]);
    if (parsedAge >= 18 && parsedAge <= 99) {
      record('age', String(parsedAge), `Age: ${parsedAge}`);
    }
  } else if (pendingSlot === 'age') {
    const standaloneAge = parseSmallCount(input);
    if (standaloneAge != null && standaloneAge >= 18 && standaloneAge <= 99) {
      record('age', String(standaloneAge), `Age: ${standaloneAge}`);
    }
  }

  // 2. Gender
  if (/\b(female|woman|girl|she|her)\b/i.test(lower)) {
    record('gender', 'Female', 'Gender: Female');
  } else if (/\b(male|man|boy|he|him)\b/i.test(lower)) {
    record('gender', 'Male', 'Gender: Male');
  }

  // 3. Smoker / tobacco status
  if (/\b(non[- ]?smoker|do not smoke|don't smoke|never smoked?|no smoking|not a smoker)\b/i.test(lower)) {
    updates.isSmoker = false;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: false, label: 'Smoking status: Non-smoker' });
  } else if (/\b(i smoke|smoker|tobacco user|yes.*smoke)\b/i.test(lower)
    || (pendingSlot === 'isSmoker' && /^(?:yes|yeah|yep|i do|smoker)\b/i.test(lower))) {
    updates.isSmoker = true;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: true, label: 'Smoking status: Smoker' });
  } else if (pendingSlot === 'isSmoker' && /^(?:no|nope|nah|non[- ]?smoker|never)\b/i.test(lower)) {
    updates.isSmoker = false;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: false, label: 'Smoking status: Non-smoker' });
  }

  // 4. Payment frequency
  if (/\bhalf[- ]?yearly\b|\bsemi[- ]?annual\b/i.test(lower)) {
    record('paymentFrequency', 'Half-Yearly', 'Payment frequency: Half-Yearly');
  } else if (/\bquarterly\b/i.test(lower)) {
    record('paymentFrequency', 'Quarterly', 'Payment frequency: Quarterly');
  } else if (/\bpay\s+monthly\b|\bmonthly\s+(?:mode|payment|frequency)\b/i.test(lower)) {
    record('paymentFrequency', 'Monthly', 'Payment frequency: Monthly');
  } else if (/\bpay\s+annually\b|\bannual\s+(?:mode|payment|frequency)\b|\byearly\s+(?:mode|payment|frequency)\b/i.test(lower)) {
    record('paymentFrequency', 'Annual', 'Payment frequency: Annual');
  }

  // 5. Annual income
  const incomePatterns = [
    /(?:earn|earning|income|salary|make|package|ctc)\s*(?:is|of|around|about|approx(?:imately)?|to)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)\s*(?:per\s*(?:year|annum|month)|annually|yearly|p\.?a\.?|monthly)?/i,
    /((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)\s*(?:annual\s*(?:income|salary)|per\s*(?:year|annum)|annually|yearly\s*income)/i,
  ];
  let matchedIncome = false;
  for (const pattern of incomePatterns) {
    const m = input.match(pattern);
    if (m) {
      let amount = parseIndianAmount(m[1]);
      if (amount != null) {
        if (/per\s*month|monthly/i.test(m[0]) && !/annual|year|annum/i.test(m[0])) {
          amount *= 12;
        }
        record('annualIncome', String(amount), `Annual income: ${formatInrPlain(amount)}`);
        matchedIncome = true;
        break;
      }
    }
  }
  if (!matchedIncome && pendingSlot === 'annualIncome') {
    if (/\b(?:no income|zero|none|student|unemployed|0)\b/i.test(lower)) {
      record('annualIncome', '0', 'Annual income: ₹0');
    } else {
      const amt = parseIndianAmount(input);
      if (amt != null && amt >= 0) {
        record('annualIncome', String(amt), `Annual income: ${formatInrPlain(amt)}`);
      }
    }
  }

  // 6. Monthly expenses
  const expenseMatch = input.match(/(?:monthly\s+(?:household\s+)?expenses?|household\s+expenses?|expenses?|spend(?:ing)?)\s*(?:are|is|of|around|about|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)(?:\s*(?:per\s*month|a\s*month|monthly|every\s*month))?/i)
    || input.match(/((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)\s*(?:monthly\s+expenses?|expenses?\s+per\s+month)/i);
  if (expenseMatch) {
    const amount = parseIndianAmount(expenseMatch[1]);
    if (amount != null) {
      record('monthlyExpenses', String(amount), `Monthly expenses: ${formatInrPlain(amount)}`);
    }
  } else if (pendingSlot === 'monthlyExpenses') {
    const amt = parseIndianAmount(input);
    if (amt != null && amt >= 0) {
      record('monthlyExpenses', String(amt), `Monthly expenses: ${formatInrPlain(amt)}`);
    }
  }

  // 7. Dependants
  const noDependantsPattern = /\b(?:no|0|zero|don't have any|do not have any|none)\s+(?:dependants?|dependents?)\b|\bno\s+one\s+relies\b/i;
  const depNumBefore = input.match(/\b(\d{1,2}|zero|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:dependants?|dependents?)\b/i);
  const depAfterLabel = input.match(/\b(?:dependants?|dependents?)\s*(?:is|are|to|=|:)?\s*(\d{1,2}|zero|none|one|two|three|four|five|six|seven|eight|nine|ten)\b/i);
  if (noDependantsPattern.test(lower)) {
    record('dependants', '0', 'Dependants: 0');
  } else if (depNumBefore) {
    const count = parseSmallCount(depNumBefore[1]);
    if (count != null) record('dependants', String(count), `Dependants: ${count}`);
  } else if (depAfterLabel) {
    const count = parseSmallCount(depAfterLabel[1]);
    if (count != null) record('dependants', String(count), `Dependants: ${count}`);
  } else {
    // Infer natural family mentions if dependants is mentioned or asked
    let familyCount = 0;
    const hasSpouse = /\b(?:wife|husband|spouse)\b/i.test(lower);
    const childMatch = lower.match(/\b(\d+|one|two|three|four)?\s*(?:kids?|child|children|sons?|daughters?)\b/i);
    const hasParents = /\b(?:both\s+)?parents?\b|\bmother\s+and\s+father\b/i.test(lower);
    const singleParent = /\b(?:mother|father|mom|dad)\b/i.test(lower) && !hasParents;
    if (hasSpouse) familyCount += 1;
    if (childMatch && /\b(kids?|child|children|sons?|daughters?)\b/i.test(childMatch[0])) {
      familyCount += childMatch[1] ? (parseSmallCount(childMatch[1]) ?? 1) : 1;
    }
    if (hasParents) familyCount += 2;
    else if (singleParent) familyCount += 1;

    if (familyCount > 0 && (pendingSlot === 'dependants' || /\bdependant|\bdependent|\bsupport|\brely\b/i.test(lower))) {
      record('dependants', String(familyCount), `Dependants: ${familyCount}`);
    } else if (pendingSlot === 'dependants') {
      if (/^(?:no|none|zero|nobody|not really|nope)\b/i.test(lower)) {
        record('dependants', '0', 'Dependants: 0');
      } else {
        const directCount = parseSmallCount(lower);
        if (directCount != null && directCount <= 12) {
          record('dependants', String(directCount), `Dependants: ${directCount}`);
        } else if (/^(?:yes|yeah|yep)\b/i.test(lower)) {
          // Wait for exact number rather than guessing!
          fieldsMentioned.push({ key: 'dependants_yes_needs_count', value: true, label: null });
        }
      }
    }
  }

  const hasExplicitFinancialKeyword = /\b(?:income|salary|earn|expenses?|spend|existing|loans?|debt|savings|investments|budget|premium|tenure|term|goal)\b/i.test(lower);

  // 8. Existing cover
  if (/\bno\s+existing\s+(?:life\s+)?(?:cover|insurance|policy)\b|\b0\s+existing\s+cover\b/i.test(lower)) {
    record('existingCover', '0', 'Existing cover: ₹0');
  } else {
    const existingMatch = input.match(/(?:existing\s+(?:life\s+)?(?:cover|insurance|policy|policies)|already\s+have\s+cover)\s*(?:is|of|worth|about|around|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
    if (existingMatch) {
      const amount = parseIndianAmount(existingMatch[1]);
      if (amount != null) record('existingCover', String(amount), `Existing cover: ${formatInrPlain(amount)}`);
    } else if (pendingSlot === 'existingCover' && !hasExplicitFinancialKeyword) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('existingCover', '0', 'Existing cover: ₹0');
      } else {
        const amt = parseIndianAmount(input);
        if (amt != null) record('existingCover', String(amt), `Existing cover: ${formatInrPlain(amt)}`);
      }
    }
  }

  // 9. Outstanding loans
  if (/\bno\s+(?:outstanding\s+)?(?:loans?|debt|liabilities|emi)\b|\bdebt[- ]?free\b/i.test(lower)) {
    record('outstandingLoans', '0', 'Outstanding loans: ₹0');
  } else {
    const loanMatch = input.match(/(?:outstanding\s+loans?|home\s+loan|car\s+loan|education\s+loan|personal\s+loan|loans?|liabilities|debt)\s*(?:is|are|of|worth|about|around|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i)
      || input.match(/((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)\s*(?:home\s+|car\s+|education\s+|personal\s+)?(?:loan|loans|debt)/i);
    if (loanMatch) {
      const amount = parseIndianAmount(loanMatch[1]);
      if (amount != null) record('outstandingLoans', String(amount), `Outstanding loans: ${formatInrPlain(amount)}`);
    } else if (pendingSlot === 'outstandingLoans' && !hasExplicitFinancialKeyword) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('outstandingLoans', '0', 'Outstanding loans: ₹0');
      } else {
        const amt = parseIndianAmount(input);
        if (amt != null) record('outstandingLoans', String(amt), `Outstanding loans: ${formatInrPlain(amt)}`);
      }
    }
  }

  // 10. Usable savings
  if (/\bno\s+(?:usable\s+)?(?:savings|investments)\b/i.test(lower)) {
    record('usableSavings', '0', 'Usable savings: ₹0');
  } else {
    const savingsMatch = input.match(/(?:usable\s+savings|savings(?:\s+and\s+investments)?|investments)\s*(?:are|is|of|worth|about|around|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
    if (savingsMatch) {
      const amount = parseIndianAmount(savingsMatch[1]);
      if (amount != null) record('usableSavings', String(amount), `Usable savings: ${formatInrPlain(amount)}`);
    } else if (pendingSlot === 'usableSavings' && !hasExplicitFinancialKeyword) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('usableSavings', '0', 'Usable savings: ₹0');
      } else {
        const amt = parseIndianAmount(input);
        if (amt != null) record('usableSavings', String(amt), `Usable savings: ${formatInrPlain(amt)}`);
      }
    }
  }

  // 11. Affordable monthly premium
  const budgetMatch = input.match(/(?:affordable\s+(?:monthly\s+)?premium|premium\s+budget|monthly\s+budget|can\s+afford|budget)\s*(?:is|of|around|about|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
  if (budgetMatch) {
    const amount = parseIndianAmount(budgetMatch[1]);
    if (amount != null) record('affordableMonthlyPremium', String(amount), `Monthly budget: ${formatInrPlain(amount)}`);
  } else if (pendingSlot === 'affordableMonthlyPremium') {
    const amt = parseIndianAmount(input);
    if (amt != null) record('affordableMonthlyPremium', String(amt), `Monthly budget: ${formatInrPlain(amt)}`);
  }

  // 12. Desired tenure
  const tenureMatch = input.match(/(?:desired\s+tenure|policy\s+term|tenure|cover\s+term|term)\s*(?:is|of|for|to|=|:)?\s*(\d{1,2})\s*(?:years?|yrs?)?/i)
    || input.match(/\bcover\s+for\s+(\d{1,2})\s*(?:years?|yrs?)\b/i);
  if (tenureMatch) {
    const years = Number(tenureMatch[1]);
    if (years >= 5 && years <= 70) {
      record('desiredTenure', String(years), `Preferred term: ${years} years`);
    }
  } else if (pendingSlot === 'desiredTenure') {
    const years = parseSmallCount(input);
    if (years != null && years >= 5 && years <= 70) {
      record('desiredTenure', String(years), `Preferred term: ${years} years`);
    }
  }

  // 13. Future life goals (e.g. "goal child education 20 lakh in 2036" or "child college in 2035 for 25 lakh")
  const goalYearCostMatch = input.match(/(?:goal|save\s+for|planning\s+for|for)\s+([a-z][a-z\s]{2,35}?)\s+(?:costing|of|for|worth)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b))\s+(?:in|by)\s+(20\d{2})/i)
    || input.match(/(?:goal|save\s+for|planning\s+for)\s+([a-z][a-z\s]{2,35}?)\s+(?:in|by)\s+(20\d{2})\s+(?:costing|of|for|worth)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b))/i);
  if (goalYearCostMatch) {
    const rawName = goalYearCostMatch[1].trim().replace(/\b\w/g, (ch) => ch.toUpperCase());
    const firstIsYear = /^20\d{2}$/.test(goalYearCostMatch[2].trim());
    const year = firstIsYear ? goalYearCostMatch[2].trim() : goalYearCostMatch[3].trim();
    const costRaw = firstIsYear ? goalYearCostMatch[3] : goalYearCostMatch[2];
    const cost = parseIndianAmount(costRaw);
    if (rawName && cost > 0 && Number(year) >= new Date().getFullYear()) {
      goalUpdates.push({ name: rawName, targetYear: String(year), estimatedAmount: String(cost) });
      fieldsMentioned.push({
        key: 'goals',
        value: { name: rawName, targetYear: String(year), estimatedAmount: String(cost) },
        label: `Life goal: ${rawName} (${formatInrPlain(cost)} by ${year})`,
      });
    }
  }

  // Merge updates onto current form to avoid losing untouched fields
  const merged = { ...currentForm, ...updates };
  if (goalUpdates.length > 0) {
    const existingGoals = Array.isArray(currentForm?.goals) ? [...currentForm.goals] : [];
    const nonEmpty = existingGoals.filter((g) => g && (g.name || g.targetYear || g.estimatedAmount));
    for (const nextGoal of goalUpdates) {
      const idx = nonEmpty.findIndex((g) => g.name.toLowerCase() === nextGoal.name.toLowerCase());
      if (idx >= 0) nonEmpty[idx] = nextGoal;
      else nonEmpty.push(nextGoal);
    }
    merged.goals = nonEmpty.length ? nonEmpty : [{ name: '', targetYear: '', estimatedAmount: '' }];
  }

  return {
    updates,
    goalUpdates,
    mergedForm: merged,
    fieldsMentioned: fieldsMentioned.filter((item) => item.label),
    pendingSlot,
    confirmedYes: pendingSlot === 'dependants' && /^(?:yes|yeah|yep)\b/i.test(lower) && !('dependants' in updates),
    wantsCalculation:
      /\b(calculate|run\s+(?:the\s+)?(?:assessment|calculation|results?|numbers)|show\s+(?:my\s+)?results?|get\s+my\s+cover)\b/i.test(lower)
      || (pendingSlot === 'confirm_calculate' && /^(?:yes|yeah|yep|sure|ok|okay|please|go ahead|calculate)\b/i.test(lower)),
  };
}

export function getAssessmentMissingFields(form = {}) {
  const missing = [];
  const hasNum = (v) => v !== '' && v != null && Number.isFinite(Number(v));

  if (!hasNum(form.age) || Number(form.age) < 18 || Number(form.age) > 99) {
    missing.push({
      key: 'age',
      prompt: 'How old are you (18–99 years)?',
      label: 'Age (18–99)',
    });
  }
  if (!['Male', 'Female', 'male', 'female'].includes(String(form.gender ?? '').trim())) {
    missing.push({
      key: 'gender',
      prompt: 'What is your gender (Male or Female)? Official sample premium rates use this.',
      label: 'Gender (Male / Female)',
    });
  }
  if (!hasNum(form.annualIncome) || Number(form.annualIncome) < 0) {
    missing.push({
      key: 'annualIncome',
      prompt: 'What is your approximate annual income (enter 0 if currently not earning)?',
      label: 'Annual income',
    });
  }
  if (!hasNum(form.monthlyExpenses) || Number(form.monthlyExpenses) < 0) {
    missing.push({
      key: 'monthlyExpenses',
      prompt: 'About how much are your monthly household expenses?',
      label: 'Monthly household expenses',
    });
  }
  if (!hasNum(form.dependants) || Number(form.dependants) < 0) {
    missing.push({
      key: 'dependants',
      prompt: 'How many dependants rely on your income (for example, 0, 1, or 2)?',
      label: 'Number of dependants',
    });
  }
  return missing;
}

export function getAssessmentNextPrompt(form = {}, extraction = null) {
  if (extraction?.confirmedYes) {
    return 'How many dependants rely on your income (for example, 1 or 2)?';
  }
  const missingRequired = getAssessmentMissingFields(form);
  if (missingRequired.length > 0) {
    return missingRequired[0].prompt;
  }
  if (form.isSmokerConfirmed !== true && form.isSmoker === false) {
    return 'Before we calculate: do you smoke or use tobacco (yes or no)?';
  }
  return 'All required details are filled on the form for your review! Tell me if you want to add existing cover, loans, savings, or correct anything — or say "yes" / "calculate" whenever you are ready to run your calculation.';
}

// ---------- Conversational Question Chaining & Topic Memory ----------

function extractProfileStateFromHistory(message, history = []) {
  const allTurns = [
    ...history.map((t) => ({ role: t.role, text: String(t.text ?? '') })),
    { role: 'user', text: String(message ?? '') },
  ];

  // Scope discovery state from the most recent recommendation-discovery starter so prior assessment or unrelated Q&A never bleeds across topics.
  let startIdx = 0;
  for (let i = allTurns.length - 1; i >= 0; i -= 1) {
    const t = allTurns[i];
    if (t.role === 'user') {
      const lower = t.text.toLowerCase();
      const hasRecommendAsk = /\b(recommend|suggest|which plan|best plan|help me (?:choose|pick|find))\b/i.test(lower);
      const hasPersonalDetail = /\b(\d{2}\s*(?:years?|yrs?)\s*old|i\s*(?:am|'m)\s*\d{2}\b|student|earn|income|salary|lakhs?|crore|parents|dependants?|kids?|wife|husband|loan)\b/i.test(lower);
      if (hasRecommendAsk && hasPersonalDetail) {
        startIdx = i;
        break;
      }
    }
  }
  const turns = allTurns.slice(startIdx);

  const state = {
    inDiscoveryFlow: false,
    age: null,
    goalFocus: null, // 'protection' | 'savings' | 'both'
    hasDependants: null, // true | false | null
    dependantCount: null,
    dependantWho: null,
    annualIncome: null,
    loanAmount: null,
    lastNamedProductNames: [],
    lastTopic: null,
  };

  for (let i = 0; i < turns.length; i += 1) {
    const turn = turns[i];
    const prevAssistant = i > 0 && turns[i - 1].role === 'assistant' ? turns[i - 1].text : '';
    const txt = turn.text;
    const lower = txt.toLowerCase();

    if (turn.role === 'assistant') {
      if (/\| Sample Plan \|/i.test(turn.text ?? '')) {
        state.inDiscoveryFlow = false;
        state.discoveryCompleted = true;
      } else if (!state.discoveryCompleted && (
        /mainly looking for financial protection|protection,\s*savings,\s*or\s*both/i.test(lower)
        || /do you have any dependants|dependants who rely/i.test(lower)
        || /approximate annual income/i.test(lower)
      )) {
        state.inDiscoveryFlow = true;
      }
      continue;
    }

    // Check if user triggered personal recommendation discovery with profile info
    const hasRecommendAsk = /\b(recommend|suggest|which plan|best plan|help me (?:choose|pick|find))\b/i.test(lower);
    const hasPersonalDetail = /\b(\d{2}\s*(?:years?|yrs?)\s*old|i\s*(?:am|'m)\s*\d{2}\b|student|earn|income|salary|lakhs?|crore|parents|dependants?|kids?|wife|husband|loan)\b/i.test(lower);
    if (hasRecommendAsk && hasPersonalDetail) {
      state.inDiscoveryFlow = true;
    }

    // Extract age
    const ageMatch = txt.match(/\b(?:i\s*(?:am|'m)|age)\s*(\d{2})\b/i)
      || txt.match(/\b(\d{2})\s*(?:years?|yrs?)\s*old\b/i);
    if (ageMatch) {
      const n = Number(ageMatch[1]);
      if (n >= 18 && n <= 99) state.age = n;
    }

    // Extract goal focus (protection / savings / both)
    if (/\bboth\b/i.test(lower) && (/protection|savings|goal/i.test(prevAssistant) || state.inDiscoveryFlow)) {
      state.goalFocus = 'both';
    } else if (/\b(?:protection\s+and\s+savings|savings\s+and\s+protection)\b/i.test(lower)) {
      state.goalFocus = 'both';
    } else if (/\b(?:pure\s+protection|financial\s+protection|just\s+protection|only\s+protection|family\s+protection|term\s+cover)\b/i.test(lower)
      || (/protection,\s*savings/i.test(prevAssistant) && /\bprotection\b/i.test(lower))) {
      state.goalFocus = 'protection';
    } else if (/\b(?:wealth|savings|investment|invest|child\s+education|retirement)\b/i.test(lower)
      && (/protection,\s*savings/i.test(prevAssistant) || state.inDiscoveryFlow)) {
      state.goalFocus = 'savings';
    }

    // Extract dependants
    if (/\b(?:no\s+dependants?|no\s+one|nobody|none)\b/i.test(lower)
      || (/dependants?/i.test(prevAssistant) && /^(?:no|nope|none|0|not yet)\b/i.test(lower))) {
      state.hasDependants = false;
      state.dependantCount = 0;
    } else if (/dependants?|rely on your income/i.test(prevAssistant) || /\bdependants?\b|\bparents?\b|\bspouse\b|\bwife\b|\bhusband\b|\bchild|\bkids?\b/i.test(lower)) {
      const who = [];
      if (/\bparents?\b|\bmother\b|\bfather\b/i.test(lower)) who.push('parents');
      if (/\bwife\b|\bhusband\b|\bspouse\b/i.test(lower)) who.push('spouse');
      if (/\bkids?\b|\bchild(?:ren)?\b/i.test(lower)) who.push('children');
      const countMatch = parseSmallCount(lower);
      if (/^(?:yes|yeah|yep)\b/i.test(lower) || who.length > 0 || (countMatch != null && countMatch > 0)) {
        state.hasDependants = true;
        if (who.length > 0) state.dependantWho = who.join(' & ');
        if (countMatch != null && countMatch > 0) state.dependantCount = countMatch;
        else if (/\bparents\b/i.test(lower)) state.dependantCount = 2;
      }
    }

    // Extract income
    const incMatch = txt.match(/(?:earn|income|salary|make|package|around|about)\s*(?:is|of)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
    if (incMatch) {
      const amt = parseIndianAmount(incMatch[1]);
      if (amt != null) state.annualIncome = amt;
    } else if (/annual income/i.test(prevAssistant)) {
      if (/\b(?:no income|student|0|zero|none|nil|not earning)\b/i.test(lower)) {
        state.annualIncome = 0;
      } else {
        const amt = parseIndianAmount(txt);
        if (amt != null) state.annualIncome = amt;
      }
    }
  }

  return state;
}

function formatPlanTable(products) {
  const header = '| Sample Plan | Type | Main Benefit | Min Annual Income |';
  const divider = '| --- | --- | --- | --- |';
  const rows = products.map((p) => {
    const minInc = p.min_annual_income_inr > 0 ? formatInrPlain(p.min_annual_income_inr) : 'No fixed minimum';
    const benefit = String(p.plain_language_summary ?? '').split('.')[0].replace(/\|/g, '/');
    return `| ${p.product_name} | ${p.product_type} | ${benefit} | ${minInc} |`;
  });
  return [header, divider, ...rows].join('\n');
}

function buildGroundedRecommendationReply(state, products = []) {
  const income = state.annualIncome ?? 0;
  const age = state.age;
  const eligible = products.filter((p) => {
    const ageOk = age == null || (age >= p.min_entry_age && age <= p.max_entry_age);
    const incOk = !p.min_annual_income_inr || income >= p.min_annual_income_inr;
    return ageOk && incOk;
  });

  const summaryBits = [
    age != null ? `Age: ${age}` : null,
    state.goalFocus ? `Goal: ${state.goalFocus === 'both' ? 'protection + savings' : state.goalFocus}` : null,
    state.hasDependants === false
      ? 'Dependants: none'
      : `Dependants: yes${state.dependantWho ? ` (${state.dependantWho})` : state.dependantCount ? ` (${state.dependantCount})` : ''}`,
    `Annual income: ${formatInrPlain(income)}`,
  ].filter(Boolean);

  let picked = [];
  if (state.goalFocus === 'protection') {
    picked = eligible.filter((p) => p.product_type === 'Term Life' || p.product_type === 'Whole Life');
  } else if (state.goalFocus === 'savings') {
    picked = eligible.filter((p) => p.product_type === 'Endowment' || p.product_type === 'ULIP');
  } else {
    const prot = eligible.filter((p) => p.product_type === 'Term Life').slice(0, 2);
    const sav = eligible.filter((p) => p.product_type === 'Endowment' || p.product_type === 'ULIP').slice(0, 2);
    picked = [...prot, ...sav];
  }
  if (picked.length === 0) {
    picked = products.filter((p) => p.min_annual_income_inr === 0).slice(0, 3);
  }
  picked = picked.slice(0, 4);

  if (income === 0) {
    const nonEarningPlans = products.filter((p) => p.min_annual_income_inr === 0).slice(0, 3);
    return {
      answer: [
        `Based on what you shared (${summaryBits.join(', ')}):`,
        '',
        '• With ₹0 income, pure income-replacement term plans typically require an earning applicant, though some plans allow non-earning applicants if an earning spouse works and holds matching cover.',
        nonEarningPlans.length ? '\nHere are sample options that have no fixed minimum annual income rule:' : '',
        nonEarningPlans.length ? formatPlanTable(nonEarningPlans) : '',
        '\nNote: Use the Assessment page ("Tell Us About Your Family & Goals") for your exact protection gap and eligible product matches.',
      ].filter(Boolean).join('\n'),
      citations: ['Sample product catalogue'],
    };
  }

  return {
    answer: [
      `Thanks! Based on what you shared (${summaryBits.join(', ')}):`,
      '',
      state.goalFocus === 'both'
        ? '• To cover both family protection and future savings without paying high combined fees, people often compare a low-cost Term Life plan (high cover for dependants) alongside a separate Savings / Endowment or ULIP option.'
        : state.goalFocus === 'protection'
          ? '• For pure family protection, a Term Life plan gives the highest sum assured (payout if you pass away) for each rupee of premium.'
          : '• For long-term savings goals, Endowment plans offer structured payouts while ULIPs invest in market-linked funds with a 5-year lock-in.',
      '',
      formatPlanTable(picked),
      '',
      '• Important: I cannot invent personal premium quotes here — fill the Assessment page ("Tell Us About Your Family & Goals") with your expenses, loans, and gender to get your exact Human Life Value, Needs cover, and official rate-table recommendations.',
    ].join('\n'),
    citations: ['Sample product catalogue', ...picked.map((p) => `Product brief: ${p.product_name} (${p.product_id})`)],
  };
}

export function resolveConversationContext({ message, selectedProductId, history = [], knowledgeBase }) {
  const safeHistory = Array.isArray(history) ? history.slice(-12) : [];
  const state = extractProfileStateFromHistory(message, safeHistory);
  const trimmed = String(message ?? '').trim();

  const mentionedProduct = Array.isArray(knowledgeBase?.products) && knowledgeBase.products.some(
    (p) => trimmed.toLowerCase().includes(p.product_name.toLowerCase()) || trimmed.includes(p.product_id),
  );

  // Check if user is actively in conversational discovery flow
  if (state.inDiscoveryFlow) {
    // Allow explicit new non-discovery questions (e.g. "What is HLV?" or "Tell me about Saffron Kesaro Term") to exit discovery naturally
    const explicitlyChangedTopic = mentionedProduct
      || /\b(what is|define|explain|tell me about|compare|hlv|human life value|needs approach|exclusion|exclusions|claim|advisor|ulip charges|suicide clause)\b/i.test(trimmed);
    if (!explicitlyChangedTopic) {
      if (!state.goalFocus) {
        return {
          handled: true,
          answer: `${state.age ? `At age ${state.age}, I can help narrow down the sample plans. ` : 'Certainly! '}Are you mainly looking for financial protection (supporting family if something happens), long-term savings, or both?`,
          citations: [],
        };
      }
      if (state.hasDependants == null) {
        return {
          handled: true,
          answer: 'Understood! Do you have any dependants who rely on your income (for example, parents, spouse, or children)?',
          citations: [],
        };
      }
      if (state.annualIncome == null) {
        return {
          handled: true,
          answer: 'Thanks! What is your approximate annual income?',
          citations: [],
        };
      }
      return {
        handled: true,
        ...buildGroundedRecommendationReply(state, knowledgeBase?.products ?? []),
      };
    }
  }

  // Follow-up resolution: resolve inferred product ID or rewrite vague follow-up questions with previous topic context
  let inferredProductId = selectedProductId ?? null;
  if (!inferredProductId && safeHistory.length > 0 && Array.isArray(knowledgeBase?.products)) {
    for (let i = safeHistory.length - 1; i >= 0; i -= 1) {
      const turnText = String(safeHistory[i]?.text ?? '');
      const matched = knowledgeBase.products.find(
        (p) => turnText.toLowerCase().includes(p.product_name.toLowerCase()) || turnText.includes(p.product_id),
      );
      if (matched) {
        inferredProductId = matched.product_id;
        break;
      }
    }
  }

  const isShortFollowUp = trimmed.split(/\s+/).length <= 8
    && /\b(it|its|that|them|those|this plan|that plan|exclusions?|riders?|benefits?|terms?|eligibility|more|simply|why|compare)\b/i.test(trimmed);

  let effectiveMessage = trimmed;
  if (isShortFollowUp && safeHistory.length > 0) {
    const lastUserTurn = [...safeHistory].reverse().find((t) => t.role === 'user');
    if (lastUserTurn && /\b(explain|simply|simple|more|elaborate|example|why)\b/i.test(trimmed) && !/\bexclusion|rider|benefit|term|eligib\b/i.test(trimmed)) {
      effectiveMessage = `${lastUserTurn.text} (please explain simply with an everyday example)`;
    } else if (inferredProductId && /\b(its|it|that plan|them|exclusions?|riders?|benefits?|eligibility|minimum|maximum|death|maturity)\b/i.test(trimmed)) {
      const prod = knowledgeBase?.products?.find((p) => p.product_id === inferredProductId);
      if (prod && !trimmed.toLowerCase().includes(prod.product_name.toLowerCase())) {
        effectiveMessage = `${trimmed} for ${prod.product_name}`;
      }
    }
  }

  return {
    handled: false,
    effectiveMessage,
    inferredProductId,
    history: safeHistory,
    profileState: state,
  };
}
