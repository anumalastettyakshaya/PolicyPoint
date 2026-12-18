import { buildClaimsTrustReport } from './reportBuilder.js';

export const COMPARISON_STATUSES = Object.freeze({
  MATCH: 'MATCH',
  MISMATCH: 'MISMATCH',
  NOT_FOUND: 'NOT FOUND',
  NEEDS_MANUAL_REVIEW: 'NEEDS MANUAL REVIEW',
});

export const POLICY_FIELDS = Object.freeze([
  ['insuredName', 'Name of the Policy Holder'],
  ['age', 'Age'],
  ['gender', 'Gender'],
  ['smokerStatus', 'Tobacco / Smoker Status'],
  ['nomineeName', 'Nominee Name'],
  ['nomineeRelationship', 'Nominee Relationship'],
  ['policyNumber', 'Policy number'],
  ['policyName', 'Policy Name'],
  ['policyTerm', 'Policy Term (Years)'],
  ['sumAssured', 'Sum assured'],
  ['premium', 'Premium'],
  ['paymentFrequency', 'Mode of Premium Payment'],
  ['policyStartDate', 'Policy start date'],
]);

const FIELD_GUIDANCE = Object.freeze({
  insuredName: {
    description: 'Full legal name of the policy holder covered under the policy.',
    whyItMatters: 'Name spelling differences between your records and the policy schedule can delay identity verification during servicing or claims.',
    mismatchAction: 'Verify the Name of the Policy Holder spelling against the policy schedule and government ID, and request an endorsement if misspelled.',
  },
  age: {
    description: 'Age of the policy holder shown in the policy schedule.',
    whyItMatters: 'An incorrect age can affect eligibility, premium rating, and policy servicing.',
    mismatchAction: 'Recheck the age entered and compare it with the policy schedule and identity proof.',
  },
  gender: {
    description: 'Gender recorded for the policy holder in the policy schedule.',
    whyItMatters: 'An incorrect personal detail can affect policy records and premium verification.',
    mismatchAction: 'Compare the gender recorded in the policy schedule with your application details.',
  },
  smokerStatus: {
    description: 'Tobacco or smoking status declared for the policy holder.',
    whyItMatters: 'A smoking-status discrepancy may affect premium rating and policy servicing.',
    mismatchAction: 'Check the tobacco or smoking declaration on the policy application and schedule.',
  },
  nomineeName: {
    description: 'Person designated to receive policy proceeds in the event of a death claim.',
    whyItMatters: 'Nominee mismatches or outdated nominee records can delay claim payout and require extra legal documentation.',
    mismatchAction: 'Verify the nominee details against the policy document and file a nomination update if needed.',
  },
  nomineeRelationship: {
    description: 'Stated relationship between the policyholder and the named nominee.',
    whyItMatters: 'Relationship discrepancies can trigger additional relationship proof checks during a claim.',
    mismatchAction: 'Confirm the nominee relationship listed on the policy schedule and update it if inaccurate.',
  },
  policyNumber: {
    description: 'Unique identifier assigned by the insurer to the policy contract.',
    whyItMatters: 'An incorrect policy number prevents accurate policy lookup and correspondence with the insurer.',
    mismatchAction: 'Check the policy number on page 1 of your policy schedule and confirm you uploaded the right document.',
  },
  policyName: {
    description: 'Name of the insurance plan shown on the policy schedule.',
    whyItMatters: 'The plan name helps confirm that the uploaded schedule belongs to the intended policy.',
    mismatchAction: 'Verify the plan name on the policy schedule and confirm that the correct document was selected.',
  },
  policyTerm: {
    description: 'Number of years the policy cover is scheduled to remain in force.',
    whyItMatters: 'A term discrepancy can change how long the family is protected.',
    mismatchAction: 'Compare the policy term in years against the policy schedule.',
  },
  sumAssured: {
    description: 'Guaranteed base cover amount stated on the policy schedule.',
    whyItMatters: 'A discrepancy in sum assured means expected family protection differs from what is documented in the schedule.',
    mismatchAction: 'Verify the coverage amount stated in the policy schedule and confirm whether riders or bonuses are listed separately.',
  },
  premium: {
    description: 'Amount payable per instalment to keep the policy active.',
    whyItMatters: 'Confusion over the premium amount can cause missed or short payments and unintended policy lapse.',
    mismatchAction: 'Check the modal premium amount and Mode of Premium Payment on the policy schedule (note base vs GST/rider totals).',
  },
  paymentFrequency: {
    description: 'How often premiums are paid (Annual, Half-Yearly, Quarterly, Monthly, or Single).',
    whyItMatters: 'Misunderstanding Mode of Premium Payment can lead to missed due dates and policy lapse outside the grace period.',
    mismatchAction: 'Verify the payment mode shown in the policy schedule and align your payment reminders.',
  },
  policyStartDate: {
    description: 'Date when policy risk cover commenced.',
    whyItMatters: 'Start date determines waiting periods, free-look timelines, and the 3-year non-contestability window.',
    mismatchAction: 'Compare the entered date against the commencement/start date printed on the policy schedule.',
  },
});

const MONTHS = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

function normalizeCurrencyAmount(text) {
  const cleaned = text
    .replace(/^(?:rs\.?|inr|₹)\s*/i, '')
    .replace(/\/-$/g, '')
    .replace(/,/g, '');
  const numericMatch = cleaned.match(/\d+(?:\.\d+)?/);
  if (!numericMatch) return text.replace(/[^\d]/g, '');
  const parsed = Number(numericMatch[0]);
  return Number.isFinite(parsed) ? String(parsed) : numericMatch[0];
}

function normalizeDate(text) {
  const isoDate = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoDate) return `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}`;
  const localDate = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (localDate) return `${localDate[3]}-${localDate[2].padStart(2, '0')}-${localDate[1].padStart(2, '0')}`;
  const dayMonthYear = text.match(/^(\d{1,2})[\s,-]+([a-z]{3,9})[\s,-]+(\d{4})$/i);
  if (dayMonthYear && MONTHS[dayMonthYear[2].toLowerCase()]) {
    return `${dayMonthYear[3]}-${MONTHS[dayMonthYear[2].toLowerCase()]}-${dayMonthYear[1].padStart(2, '0')}`;
  }
  const monthDayYear = text.match(/^([a-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (monthDayYear && MONTHS[monthDayYear[1].toLowerCase()]) {
    return `${monthDayYear[3]}-${MONTHS[monthDayYear[1].toLowerCase()]}-${monthDayYear[2].padStart(2, '0')}`;
  }
  return text.replace(/\s+/g, ' ');
}

function normalizeValue(field, value) {
  const text = String(value ?? '').trim();
  if (['sumAssured', 'premium'].includes(field)) return normalizeCurrencyAmount(text);
  if (['age', 'policyTerm'].includes(field)) {
    return text.match(/\d+(?:\.\d+)?/)?.[0] ?? text.replace(/\s+/g, ' ');
  }
  if (['gender', 'smokerStatus'].includes(field)) return text.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (field === 'paymentFrequency' || field === 'nomineeRelationship') {
    return text.replace(/[^A-Za-z]/g, '');
  }
  if (field === 'policyStartDate') return normalizeDate(text);
  return text.replace(/\s+/g, ' ');
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normalizeOcrConfusables(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/rn/g, 'm')
    .replace(/[0]/g, 'o')
    .replace(/[1|l]/g, 'i')
    .replace(/[5]/g, 's')
    .replace(/[8]/g, 'b')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyOcrUncertainty(field, enteredNormalized, extractedNormalized, extractedMeta) {
  if (extractedMeta?.uncertain) return true;
  if (typeof extractedMeta?.confidence === 'number' && extractedMeta.confidence < 75) return true;
  if (!enteredNormalized || !extractedNormalized) return false;
  if (extractedMeta?.source !== 'ocr') return false;

  if (normalizeOcrConfusables(enteredNormalized) === normalizeOcrConfusables(extractedNormalized)) {
    return true;
  }
  if (!['sumAssured', 'premium', 'age', 'policyTerm', 'policyStartDate'].includes(field)
    && Math.max(enteredNormalized.length, extractedNormalized.length) >= 5
    && levenshteinDistance(enteredNormalized, extractedNormalized) <= 2) {
    return true;
  }
  return false;
}

export function comparePolicyFields(enteredFields = {}, extractedFields = {}) {
  return POLICY_FIELDS.map(([key, label]) => {
    const guidance = FIELD_GUIDANCE[key] ?? {
      description: `Policy ${label.toLowerCase()} value.`,
      whyItMatters: 'Differences between your records and the policy document can delay servicing or claims.',
      mismatchAction: 'Review the original policy and request a correction if the discrepancy is confirmed.',
    };
    const enteredValue = String(enteredFields[key] ?? '').trim();
    const extracted = extractedFields[key];
    const extractedMeta = typeof extracted === 'object' && extracted ? extracted : null;
    const extractedValue = typeof extracted === 'string' ? extracted : extracted?.value ?? '';
    const enteredNorm = normalizeValue(key, enteredValue);
    const extractedNorm = normalizeValue(key, extractedValue);
    const page = extractedMeta?.page ?? null;
    const pageRef = page != null ? ` on page ${page}` : ' in the uploaded document';
    const confidenceNote = typeof extractedMeta?.confidence === 'number'
      ? ` (OCR confidence: ${extractedMeta.confidence}%)`
      : '';

    let status;
    let explanation;
    let nextAction;

    if (!extractedValue) {
      status = COMPARISON_STATUSES.NOT_FOUND;
      explanation = `${label} could not be found or extracted from the uploaded document. It may use a different label format, appear on another schedule page, or be unreadable.`;
      nextAction = 'Check the original policy document manually—do not assume the entered value is verified.';
    } else if (!enteredValue) {
      status = COMPARISON_STATUSES.NEEDS_MANUAL_REVIEW;
      explanation = `The uploaded document lists "${extractedValue}"${pageRef}, but no value was entered in the form to verify it against.`;
      nextAction = `Check the original document${pageRef} and enter this field if you want it verified.`;
    } else if (enteredNorm === extractedNorm) {
      if (extractedMeta?.uncertain || (typeof extractedMeta?.confidence === 'number' && extractedMeta.confidence < 75)) {
        status = COMPARISON_STATUSES.NEEDS_MANUAL_REVIEW;
        explanation = `Extracted "${extractedValue}"${pageRef}${confidenceNote}, which appears to match "${enteredValue}", but OCR scan confidence is too low to confirm automatically.`;
        nextAction = `Verify ${label.toLowerCase()} manually against the original document${pageRef}.`;
      } else {
        status = COMPARISON_STATUSES.MATCH;
        explanation = `Verified: entered "${enteredValue}" matches the value extracted${pageRef} ("${extractedValue}").`;
        nextAction = 'No discrepancy detected; keep your records aligned with the original policy.';
      }
    } else if (isLikelyOcrUncertainty(key, enteredNorm, extractedNorm, extractedMeta)) {
      status = COMPARISON_STATUSES.NEEDS_MANUAL_REVIEW;
      explanation = `OCR extracted "${extractedValue}"${pageRef}${confidenceNote} versus entered "${enteredValue}". Because scan quality or look-alike characters (such as 0/O or 1/l) may affect OCR, this is flagged for manual verification rather than marked a definite mismatch.`;
      nextAction = `Inspect ${label.toLowerCase()} directly on the original document${pageRef}.`;
    } else {
      status = COMPARISON_STATUSES.MISMATCH;
      explanation = `Discrepancy found: you entered "${enteredValue}", whereas the document shows "${extractedValue}"${pageRef}.`;
      nextAction = guidance.mismatchAction;
    }

    return {
      key,
      field: label,
      fieldDescription: guidance.description,
      whyItMatters: guidance.whyItMatters,
      enteredValue,
      extractedValue,
      status,
      page,
      ...(typeof extractedMeta?.confidence === 'number' ? { confidence: extractedMeta.confidence } : {}),
      ...(extractedMeta?.uncertain ? { uncertain: true } : {}),
      explanation,
      nextAction,
    };
  });
}

export { buildClaimsTrustReport };

