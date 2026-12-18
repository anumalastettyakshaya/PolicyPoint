const LABELS = {
  insuredName: [
    'insured name', 'insured full name', 'Name of the Policy Holder', 'life assured name', 'life assured',
    'name of life assured', 'policyholder name', 'name of insured', 'policyholder',
    'name of the policy holder', 'name of policy holder', 'policy holder name',
    'proposer name', 'customer name', 'name of proposer',
  ],
  age: [
    'age of life assured', 'age of insured', 'age at entry', 'entry age', 'age',
  ],
  gender: [
    'gender', 'sex of life assured', 'life assured gender',
  ],
  smokerStatus: [
    'tobacco smoker status', 'tobacco status', 'smoker status', 'smoking status',
    'smoking habit', 'tobacco use',
  ],
  nomineeName: [
    'nominee name', 'nominee full name', 'name of nominee', 'beneficiary name',
    'beneficiary', 'nominee',
  ],
  nomineeRelationship: [
    'nominee relationship', 'relationship with nominee', 'relationship with life assured',
    'relation with nominee', 'relationship', 'relation',
  ],
  policyNumber: [
    'policy number', 'policy no', 'policy no.', 'policy #', 'contract number',
    'certificate number', 'policy id',
  ],
  policyName: [
    'policy name', 'product name', 'plan name', 'name of policy',
  ],
  policyTerm: [
    'policy term years', 'policy term', 'term of policy', 'policy duration',
  ],
  sumAssured: [
    'sum assured', 'sum insured', 'basic sum assured', 'base sum assured',
    'coverage amount', 'cover amount', 'death benefit',
  ],
  premium: [
    'premium amount', 'modal premium', 'annual premium', 'monthly premium',
    'half-yearly premium', 'quarterly premium', 'installment premium',
    'total premium', 'premium',
  ],
  paymentFrequency: [
    'Mode of Premium Payment', 'payment frequency', 'premium frequency', 'premium mode', 'payment mode',
    'mode of payment', 'billing frequency',
  ],
  policyStartDate: [
    'policy start date', 'commencement date', 'date of commencement',
    'risk commencement date', 'inception date', 'effective date', 'start date',
  ],
};

function normalizeLabel(label) {
  return label.toLowerCase().replace(/[^a-z]/g, '');
}

function stripValue(value) {
  return value.trim().replace(/^[\s:=-]+|[\s;|]+$/g, '').slice(0, 160);
}

const LOW_OCR_CONFIDENCE_THRESHOLD = 75;

function isUncertainOcrValue(field, value, confidence, source) {
  if (typeof confidence === 'number' && confidence < LOW_OCR_CONFIDENCE_THRESHOLD) {
    return true;
  }
  if (/[\uFFFD]|\?{2,}/.test(value)) return true;
  if (source === 'ocr' && ['sumAssured', 'premium'].includes(field) && /[ol]/i.test(value.replace(/^(?:rs\.?|inr|₹)/i, ''))) {
    return true;
  }
  return false;
}

export function extractPolicyFields(pages) {
  const extracted = {};
  const normalizedLabels = Object.entries(LABELS)
    .flatMap(([field, labels]) => labels.map((label) => [field, normalizeLabel(label)]))
    .sort((a, b) => b[1].length - a[1].length);

  for (const page of pages ?? []) {
    const pageText = typeof page === 'string' ? page : page?.text;
    const pageNumber = typeof page === 'string' ? 1 : page?.pageNumber ?? 1;
    const pageSource = typeof page === 'string' ? null : page?.source ?? null;
    const pageConfidence = typeof page === 'string' ? null : page?.confidence ?? null;
    const ocrLines = typeof page === 'string' || !Array.isArray(page?.lines) ? null : page.lines;

    const lines = String(pageText ?? '').split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const separator = line.match(/^\s*[\W]*([^:|—–-]{2,60})\s*(?:[:|—–]|\s-\s)\s*(.*?)\s*$/)
        ?? line.match(/^\s*[\W]*([A-Za-z][A-Za-z .]{2,40}?)\s{2,}(.*?)\s*$/);
      if (!separator) continue;
      const label = normalizeLabel(separator[1]);
      const matchingField = normalizedLabels.find(([, normalized]) => (
        label === normalized || label.startsWith(normalized)
      ));
      if (!matchingField) continue;
      const [field] = matchingField;
      const value = stripValue(separator[2]);
      if (!value || extracted[field]) continue;

      const matchedOcrLine = ocrLines?.find((entry) => entry.text && line.trim() && entry.text.includes(line.trim()))
        ?? ocrLines?.[index];
      const confidence = typeof matchedOcrLine?.confidence === 'number'
        ? matchedOcrLine.confidence
        : pageConfidence;
      const uncertain = isUncertainOcrValue(field, value, confidence, pageSource);
      extracted[field] = {
        value,
        page: pageNumber,
        ...(pageSource ? { source: pageSource } : {}),
        ...(typeof confidence === 'number' ? { confidence: Math.round(confidence) } : {}),
        ...(uncertain ? { uncertain: true } : {}),
      };
    }
  }
  return extracted;
}

