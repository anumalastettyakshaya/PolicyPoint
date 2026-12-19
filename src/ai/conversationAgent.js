import {
  getLocalizedCopy,
  normalizeMultilingualInput,
} from './languages.js';

const WORD_NUMBERS = new Map([
  ['zero', 0], ['none', 0], ['no', 0], ['nil', 0], ['లేదు', 0], ['సున్నా', 0], ['शून्य', 0], ['नहीं', 0], ['कोई नहीं', 0], ['பூஜ்ஜியம்', 0], ['ಸೊನ್ನೆ', 0], ['শূন্য', 0],
  ['one', 1], ['single', 1], ['a', 1], ['ఒక', 1], ['ఒకరు', 1], ['okaru', 1], ['ఒక్కరు', 1], ['एक', 1], ['ek', 1], ['ஒன்று', 1], ['ஒருவர்', 1], ['ಒಂದು', 1], ['ಒಬ್ಬರು', 1], ['এক', 1],
  ['two', 2], ['both', 2], ['couple', 2], ['రెండు', 2], ['ఇద్దరు', 2], ['iddaru', 2], ['rendu', 2], ['दो', 2], ['do', 2], ['दोन', 2], ['இரண்டு', 2], ['இருவர்', 2], ['ಎರಡು', 2], ['ಇಬ್ಬರು', 2], ['দুই', 2], ['দুজন', 2],
  ['three', 3], ['మూడు', 3], ['ముగ్గురు', 3], ['mugguru', 3], ['तीन', 3], ['teen', 3], ['மூன்று', 3], ['மூவர்', 3], ['ಮೂರು', 3], ['ಮೂವರು', 3], ['তিন', 3],
  ['four', 4], ['నాలుగు', 4], ['నలుగురు', 4], ['चार', 4], ['chaar', 4], ['நான்கு', 4], ['ನಾಲ್ಕು', 4], ['চার', 4],
  ['five', 5], ['ఐదు', 5], ['ఐదుగురు', 5], ['पाँच', 5], ['पांच', 5], ['paanch', 5], ['ஐந்து', 5], ['ಐದು', 5], ['পাঁচ', 5],
  ['six', 6], ['छह', 6], ['छह', 6], ['ஆறு', 6], ['ಆರು', 6], ['ছয়', 6], ['ছয়', 6],
  ['सात', 7], ['ஏழு', 7], ['ಏಳು', 7], ['সাত', 7],
  ['आठ', 8], ['எட்டு', 8], ['ಎಂಟು', 8], ['আট', 8],
  ['नौ', 9], ['ஒன்பது', 9], ['ಒಂಬತ್ತು', 9], ['নয়', 9], ['নয়', 9],
  ['दस', 10], ['பத்து', 10], ['ಹತ್ತು', 10], ['দশ', 10],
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
  { key: 'paymentFrequency', label: 'Preferred Mode of Premium Payment' },
  { key: 'goals', label: 'Future life goals' },
]);

const ASSESSMENT_START_PATTERN = /\b(?:help me (?:calculate|complete|fill(?: in)?|start)|i (?:want|need) to (?:complete|fill|start)|let'?s (?:complete|start)|complete (?:my )?(?:insurance )?assessment|fill (?:in )?(?:my )?(?:assessment )?details|calculate my insurance needs|start (?:my )?assessment)\b|(?:అసెస్‌మెంట్|మూల్యాంకనం|అంచనా).{0,24}(?:పూర్తి|నింప|లెక్క)|(?:मूल्यांकन|आकलन).{0,24}(?:पूरा|भर|गणना)|(?:மதிப்பீடு).{0,24}(?:நிரப்ப|கணக்க)/i;
const QUESTION_PATTERN = /\b(?:what|how|which|why|when|who|can you|could you|would you|should|explain|tell me|do|does|is it|are)\b|(?:ఏమి|ఎలా|ఎందుకు|ఏది|చెప్పగలరా|क्या|कैसे|क्यों|कौन|कितना|कितनी|बताएं|समझाएं)|[?？]/i;
const FINANCIAL_UNIT_PATTERN = /₹|rs\.?|inr|रुपये|रु\.?|\b(?:crores?|cr|lakhs?|lacs?|lac|l|thousands?|k)\b|లక్ష|కోటి|వేలు|लाख|करोड़|करोड|हज़ार|हजार|லட்ச|கோடி|ஆயிரம்|ಲಕ್ಷ|ಕೋಟಿ|ಸಾವಿರ|লক্ষ|লাখ|কোটি|হাজার/i;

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
  const cleaned = normalizeMultilingualInput(rawText)
    .toLowerCase()
    .replace(/₹|rs\.?|inr|రూపాయలు|రూ\.|रुपये|रु\.?/gi, ' ')
    .replace(/,/g, '')
    .trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b|లక్ష(?:ల|లు)?|కోట్(?:లు|ి)|కోటి|వేలు|लाख(?:ों)?|करोड़|करोड|हज़ार|हजार|lakshalu|koti|லட்ச(?:ம்|ங்கள்)?|கோடி|ஆயிரம்|ಲಕ್ಷ(?:ಗಳು)?|ಕೋಟಿ|ಸಾವಿರ|লক্ষ|লাখ|কোটি|হাজার)?/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  const unit = (match[2] ?? '').toLowerCase();
  if (/^(?:cr|కో|करो|koti|கோ|கோடி|ಕೋ|কোটি)/.test(unit)) return Math.round(value * 10000000);
  if (/^(?:l|లక్ష|लाख|லட்ச|லட்சம்|ಲಕ್ಷ|লক্ষ|লাখ)/.test(unit)) return Math.round(value * 100000);
  if (unit === 'k' || /^(?:thousand|వేలు|हज|हज़|ஆயிரம்|ಸಾವಿರ|হাজার)/.test(unit)) return Math.round(value * 1000);
  return Math.round(value);
}

function parseAssessmentAmount(rawText) {
  const amount = parseIndianAmount(rawText);
  if (amount == null) return { amount: null, ambiguous: false };
  const raw = normalizeMultilingualInput(rawText).trim();
  const hasIndianGrouping = /\d{1,3}(?:,\d{2,3})+/.test(raw);
  const digitCount = (raw.match(/\d/g) ?? []).length;
  return {
    amount,
    ambiguous: !FINANCIAL_UNIT_PATTERN.test(raw) && !hasIndianGrouping && digitCount < 4,
  };
}

function parseSmallCount(rawText) {
  const normalized = normalizeMultilingualInput(rawText).toLowerCase().trim();
  const digit = normalized.match(/\b(\d{1,2})\b/);
  if (digit) return Number(digit[1]);
  for (const [word, value] of WORD_NUMBERS.entries()) {
    const isAscii = /^[a-z0-9\s-]+$/.test(word);
    if (isAscii ? new RegExp(`\\b${escapeRegex(word)}\\b`, 'i').test(normalized) : normalized.includes(word)) {
      return value;
    }
  }
  return null;
}

function detectPendingAssessmentSlot(history = [], explicitPendingField = null) {
  if (explicitPendingField) return explicitPendingField;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const turn = history[i];
    if (turn?.role !== 'assistant') continue;
    if (turn.mode && turn.mode !== 'assessment-assistant') return null;
    const text = String(turn.text ?? '').toLowerCase();
    if (/which optional detail|which optional information|which ऐच्छिक जानकारी|पहले कौन-सी ऐच्छिक|முதலில் எந்த விருப்ப|ಮೊದಲು ಯಾವ ಐಚ್ಛಿಕ|আগে কোন ঐচ্ছিক/i.test(text)) {
      return 'optional_detail';
    }
    if (/should i run the calculation|ready to calculate|ready to run your calculation|calculate your results|whenever you are ready|\boptional\b|விருப்பமானவை|ஐச்சிக|ఐచ్ఛిక|ऐच्छिक|वैकल्पिक|ಐಚ್ಛಿಕ|ঐচ্ছিক/i.test(text)) {
      return 'confirm_calculate';
    }
    if (/\bgender\b|\bmale or female\b|లింగం|పురుషుడు|लिंग|पुरुष|பாலினம்|ಲಿಂಗ|लिंग|লিঙ্গ/i.test(text)) return 'gender';
    if (/\bsmok(e|er|ing)\b|\btobacco\b|ధూమపానం|పొగాకు|धूम्रपान|तंबाकू|புகை|புகையிலை|ಧೂಮಪಾನ|ತಂಬಾಕು|धूम्रपान|तंबाखू|ধূমপান|তামাক/i.test(text)) return 'isSmoker';
    if (/\bhow old\b|\byour age\b|వయస్సు|उम्र|வயது|வயது|ವಯಸ್ಸು|वय|বয়স|বয়স/i.test(text)) return 'age';
    if (/\bannual income\b|\byearly income\b|\bhow much do you earn\b|సంవత్సర ఆదాయం|सालाना आय|ஆண்டு வருமானம்|வருமானம்|ವಾರ್ಷಿಕ ಆದಾಯ|ಆದಾಯ|वार्षिक उत्पन्न|उत्पन्न|বার্ষিক আয়|বার্ষিক আয়|আয়|আয়/i.test(text)) return 'annualIncome';
    if (/\bmonthly (?:household )?expenses\b|\bspend (?:each|per) month\b|నెలవారీ కుటుంబ ఖర్చులు|मासिक खर्च|மாதச் செலவு|மாத செலவு|ಮಾಸಿಕ ಖರ್ಚು|ತಿಂಗಳ ಖರ್ಚು|मासिक खर्च|মাসিক খরচ/i.test(text)) return 'monthlyExpenses';
    if (/\bdependant|\bdependent\b|\brely on your income\b|ఆధారపడే|ఆధారపడుతున్నారు|निर्भर|சார்ந்திருப்ப|சார்ந்தவர்|ಅವಲಂಬಿತ|ಅವಲಂಬಿಸಿರುವ|अवलंबित|निर्भर|নির্ভরশীল/i.test(text)) return 'dependants';
    if (/\bexisting (?:life )?cover\b|\bcurrent insurance\b|ఇప్పటికే ఉన్న లైఫ్ కవర్|पहले से कोई बीमा/i.test(text)) return 'existingCover';
    if (/\boutstanding loans?\b|\bany loans?\b|\bdebt\b|లోన్|అప్పు|कर्ज/i.test(text)) return 'outstandingLoans';
    if (/\busable savings\b|\bsavings and investments\b|పొదుపు|बचत/i.test(text)) return 'usableSavings';
    if (/\bmonthly (?:premium )?budget\b|\bafford per month\b|\baffordable monthly premium\b|బడ్జెట్|बजट/i.test(text)) return 'affordableMonthlyPremium';
    if (/\bpolicy term\b|\bdesired tenure\b|\bhow many years\b/i.test(text)) return 'desiredTenure';
    if (/\bfuture life goal\b|\bmajor goal\b|\btarget year\b/i.test(text)) return 'goals';
    break;
  }
  return null;
}

export function extractAssessmentFieldsFromText(text, currentForm = {}, history = [], language = 'en', {
  pendingField = null,
} = {}) {
  const input = normalizeMultilingualInput(text).trim();
  if (!input) return { updates: {}, goalUpdates: [], fieldsMentioned: [] };

  const updates = {};
  const fieldsMentioned = [];
  const goalUpdates = [];
  const detectedPendingSlot = detectPendingAssessmentSlot(history, pendingField);
  const pendingSlot = detectedPendingSlot === 'isSmokerConfirmed' ? 'isSmoker' : detectedPendingSlot;
  const lower = input.toLowerCase();
  const fieldLabels = getLocalizedCopy(language).fieldLabels ?? {};
  const label = (key, fallback) => fieldLabels[key] ?? fallback;
  const clarifications = [];
  const clarify = (field, reason = 'invalid') => {
    clarifications.push({ field, reason });
  };

  const record = (key, value, label) => {
    updates[key] = value;
    fieldsMentioned.push({ key, value, label });
  };

  // 1. Age (English + Telugu + Hindi + Tenglish + Hinglish)
  const ageMatch = input.match(/\b(?:i\s*(?:am|'m)|my\s+age\s+is|age(?:\s*(?:is|to|=|:))?|umr|umar|vayasu)\s*(\d{2})\b/i)
    || input.match(/\b(\d{2})\s*(?:years?|yrs?|years?\s*old|saal|samvatsaralu|samvatsaram|వయస్సు|సంవత్సరాలు|సాలు|साल|वर्ष|வயது|ஆண்டுகள்|ವಯಸ್ಸು|ವರ್ಷ|वय|वर्षे|বয়স|বয়স|বছর)/i)
    || input.match(/(?:వయస్సు|उम्र|வயது|ವಯಸ್ಸು|वय|বয়স|বয়স)\s*[:=]?\s*(\d{2})/);
  if (ageMatch) {
    const parsedAge = Number(ageMatch[1]);
    if (parsedAge >= 18 && parsedAge <= 99) {
      record('age', String(parsedAge), `${label('age', 'Age')}: ${parsedAge}`);
    } else {
      clarify('age');
    }
  } else if (pendingSlot === 'age' && !QUESTION_PATTERN.test(input)) {
    const standaloneAge = parseSmallCount(input);
    if (standaloneAge != null && standaloneAge >= 18 && standaloneAge <= 99) {
      record('age', String(standaloneAge), `${label('age', 'Age')}: ${standaloneAge}`);
    } else if (standaloneAge != null) {
      clarify('age');
    }
  }

  if (/\b(female|woman|girl|she|her|ladki|mahila)\b|స్త్రీ|మహిళ|ఆడ|महिला|स्त्री|औरत|பெண்|ಮಹಿಳೆ|स्त्री|महिला|মহিলা/i.test(lower)) {
    record('gender', 'Female', `${label('gender', 'Gender')}: Female`);
  } else if (/\b(male|man|boy|he|him|ladka|purush|purushudu)\b|పురుషుడు|మగ|पुरुष|आदमी|ஆண்|ಪುರುಷ|पुरुष|পুরুষ/i.test(lower)) {
    record('gender', 'Male', `${label('gender', 'Gender')}: Male`);
  } else if (pendingSlot === 'gender' && /\b(?:non[- ]?binary|other|prefer not to say)\b/i.test(lower)) {
    clarify('gender', 'unsupported-option');
  }

  if (/\b(non[- ]?smoker|do not smoke|don't smoke|never smoked?|no smoking|not a smoker)\b|ధూమపానం చేయను|పొగాకు.*వాడను|పొగాకు.*లేదు|तंबाकू नहीं|धूम्रपान नहीं|புகைபிடிப்பதில்லை|புகையிலை.*இல்லை|ಧೂಮಪಾನ.*ಮಾಡುವುದಿಲ್ಲ|ತಂಬಾಕು.*ಬಳಸುವುದಿಲ್ಲ|ಧೂಮಪಾನ.*ಇಲ್ಲ|ತಂಬಾಕು.*ಇಲ್ಲ|धूम्रपान करत नाही|तंबाखू.*नाही|ধূমপান করি না|তামাক.*না/i.test(lower)) {
    updates.isSmoker = false;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: false, label: `${label('smoker', 'Smoking status')}: Non-smoker` });
  } else if (/\b(?:i smoke|i am a smoker|i'm a smoker|i use tobacco|i am a tobacco user|i vape|i use gutka|i chew tobacco)\b|ధూమపానం చేస్తాను|పొగాకు.*వాడతాను|तंबाकू का उपयोग|धूम्रपान करता हूँ|புகைபிடிக்கிறேன்|புகையிலை பயன்படுத்துகிறேன்|ಧೂಮಪಾನ ಮಾಡುತ್ತೇನೆ|ತಂಬಾಕು ಬಳಸುತ್ತೇನೆ|तंबाखू वापरतो|धूम्रपान करते|ধূমপান করি/i.test(lower)
    || (pendingSlot === 'isSmoker' && /^(?:yes|yeah|yep|i do|smoker|avunu|haan)\b|అవును|हाँ|ஆம்|ಹೌದು|हो|হ্যাঁ/i.test(lower))) {
    updates.isSmoker = true;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: true, label: `${label('smoker', 'Smoking status')}: Smoker` });
  } else if (pendingSlot === 'isSmoker' && /^(?:no|nope|nah|non[- ]?smoker|never|kadu|kaadu|ledu|nahi|nahin)\b|కాదు|లేదు|नहीं|இல்லை|இல்ல|ಇಲ್ಲ|नाही|नाही|না|নয়/i.test(lower)) {
    updates.isSmoker = false;
    updates.isSmokerConfirmed = true;
    fieldsMentioned.push({ key: 'isSmoker', value: false, label: `${label('smoker', 'Smoking status')}: Non-smoker` });
  } else if (pendingSlot === 'isSmoker' && /\b(?:sometimes|occasionally|not sure|maybe)\b/i.test(lower)) {
    clarify('isSmokerConfirmed', 'invalid');
  }

  // 4. Mode of Premium Payment
  if (/\bhalf[- ]?yearly\b|\bsemi[- ]?annual\b|అర్ధ\s*వార్షిక|अर्धवार्षिक/i.test(lower)) {
    record('paymentFrequency', 'Half-Yearly', 'Mode of Premium Payment: Half-Yearly');
  } else if (/\bquarterly\b|త్రైమాసిక|तिमाही/i.test(lower)) {
    record('paymentFrequency', 'Quarterly', 'Mode of Premium Payment: Quarterly');
  } else if (/\bpay\s+monthly\b|\bmonthly\s+(?:mode|payment|frequency)\b/i.test(lower)) {
    record('paymentFrequency', 'Monthly', 'Mode of Premium Payment: Monthly');
  } else if (/\bpay\s+annually\b|\bannual\s+(?:mode|payment|frequency)\b|\byearly\s+(?:mode|payment|frequency)\b/i.test(lower)) {
    record('paymentFrequency', 'Annual', 'Mode of Premium Payment: Annual');
  }

  // 5. Annual income (English + Telugu + Hindi + Tenglish + Hinglish)
  const AMT_GROUP = '((?:₹|rs\\.?|inr)?\\s*\\d[\\d,]*(?:\\.\\d+)?\\s*(?:crores?|cr\\b|lakhs?|lac\\b|l\\b|thousands?|k\\b|లక్ష(?:ల|లు)?|కోట్(?:లు|ి)|కోటి|వేలు|लाख(?:ों)?|करोड़|करोड|हज़ार|हजार|lakshalu|koti|லட்ச(?:ம்|ங்கள்)?|கோடி|ஆயிரம்|ಲಕ್ಷ(?:ಗಳು)?|ಕೋಟಿ|ಸಾವಿರ|লক্ষ|লাখ|কোটি|হাজার)?)';
  const incomePatterns = [
    new RegExp(`(?:earn|earning|income|salary|make|package|ctc|aadayam|kamai|aamdani|ఆదాయం|జీతం|సంపాదన|आय|कमाई|आमदनी|वेतन|வருமானம்|ஆண்டு வருமானம்|ಆದಾಯ|ವಾರ್ಷಿಕ ಆದಾಯ|उत्पन्न|वार्षिक उत्पन्न|আয়|আয়|বার্ষিক আয়|বার্ষিক আয়)\\s*(?:is|of|around|about|approx(?:imately)?|actually|currently|to|entha|hai|है|=|:)?\\s*${AMT_GROUP}\\s*(?:per\\s*(?:year|annum|month)|annually|yearly|p\\.?a\\.?|monthly)?`, 'i'),
    new RegExp(`${AMT_GROUP}\\s*(?:annual\\s*(?:income|salary)|per\\s*(?:year|annum)|annually|yearly\\s*income|varshik|వార్షిక ఆదాయం|సంవత్సర ఆదాయం|सालाना आय|वार्षिक आय|ஆண்டு வருமானம்|ವಾರ್ಷಿಕ ಆದಾಯ|वार्षिक उत्पन्न|বার্ষিক আয়|বার্ষিক আয়)`, 'i'),
  ];
  let matchedIncome = false;
  for (const pattern of incomePatterns) {
    const m = input.match(pattern);
    if (m) {
      const parsed = parseAssessmentAmount(m[1]);
      let amount = parsed.amount;
      if (amount != null) {
        if (parsed.ambiguous) {
          clarify('annualIncome', 'ambiguous-amount');
          matchedIncome = true;
          break;
        }
        if (/per\s*month|monthly|నెలకు|महीने/i.test(m[0]) && !/annual|year|annum|వార్షిక|సालाना/i.test(m[0])) {
          amount *= 12;
        }
        record('annualIncome', String(amount), `${label('income', 'Annual income')}: ${formatInrPlain(amount)}`);
        matchedIncome = true;
        break;
      }
    }
  }
  if (!matchedIncome && pendingSlot === 'annualIncome' && !QUESTION_PATTERN.test(input)) {
    if (/\b(?:no income|zero income|unemployed|0)\b|ఆదాయం లేదు|आय नहीं/i.test(lower)) {
      record('annualIncome', '0', `${label('income', 'Annual income')}: ₹0`);
    } else if (/\bstudent\b/i.test(lower)) {
      clarify('annualIncome', 'student-income-unknown');
    } else {
      const parsed = parseAssessmentAmount(input);
      if (parsed.amount != null && parsed.amount >= 0) {
        if (parsed.ambiguous) clarify('annualIncome', 'ambiguous-amount');
        else record('annualIncome', String(parsed.amount), `${label('income', 'Annual income')}: ${formatInrPlain(parsed.amount)}`);
      }
    }
  }

  // 6. Monthly expenses (English + Telugu + Hindi + Tenglish + Hinglish)
  const expenseMatch = input.match(new RegExp(`(?:monthly\\s+(?:household\\s+)?expenses?|household\\s+expenses?|expenses?|spend(?:ing)?|kharchu|kharchulu|kharcha|ఖర్చు(?:లు)?|నెలవారీ ఖర్చు(?:లు)?|खर्च|मासिक खर्च|खर्चा|மாதச்? செலவு|செலவு|ಮಾಸಿಕ ಖರ್ಚು|ತಿಂಗಳ ಖರ್ಚು|खर्च|मासिक खर्च|মাসিক খরচ)\\s*(?:are|is|of|around|about|actually|to|hai|है|=|:)?\\s*${AMT_GROUP}(?:\\s*(?:per\\s*month|a\\s*month|monthly|every\\s*month))?`, 'i'))
    || input.match(new RegExp(`${AMT_GROUP}\\s*(?:monthly\\s+expenses?|expenses?\\s+per\\s+month|ఖర్చు|खर्च|செலவு|ಖರ್ಚು|खर्च|খরচ)`, 'i'));
  if (expenseMatch) {
    const parsed = parseAssessmentAmount(expenseMatch[1]);
    if (parsed.amount != null) {
      if (parsed.ambiguous) clarify('monthlyExpenses', 'ambiguous-amount');
      else record('monthlyExpenses', String(parsed.amount), `${label('expenses', 'Monthly expenses')}: ${formatInrPlain(parsed.amount)}`);
    }
  } else if (pendingSlot === 'monthlyExpenses' && !QUESTION_PATTERN.test(input)) {
    const parsed = parseAssessmentAmount(input);
    if (parsed.amount != null && parsed.amount >= 0) {
      if (parsed.ambiguous) clarify('monthlyExpenses', 'ambiguous-amount');
      else record('monthlyExpenses', String(parsed.amount), `${label('expenses', 'Monthly expenses')}: ${formatInrPlain(parsed.amount)}`);
    }
  }

  // 7. Dependants (supports "Two people.", "ఇద్దరు", "दो लोग", etc.)
  const noDependantsPattern = /\b(?:no|0|zero|don't have any|do not have any|none)\s+(?:dependants?|dependents?|people)\b|\bno\s+one\s+relies\b|ఆధారపడేవారు లేరు|कोई निर्भर नहीं/i;
  const depCountWords = '(\\d{1,2}|zero|none|one|two|three|four|five|six|seven|eight|nine|ten|ఒకరు|ఇద్దరు|ముగ్గురు|నలుగురు|ఒక|రెండు|మూడు|నాలుగు|एक|दो|दोन|तीन|चार|पांच|iddaru|mugguru|ek|do|teen|இருவர்|இரண்டு|மூவர்|மூன்று|ಒಬ್ಬರು|ಇಬ್ಬರು|ಮೂವರು|ಒಂದು|ಎರಡು|ಮೂರು|এক|দুই|দুজন|তিন|চার|পাঁচ)';
  const depNumBefore = input.match(new RegExp(`${depCountWords}\\s*(?:dependants?|dependents?|people|persons?|members?|family members?|ఆధారపడినవారు|ఆధారపడేవారు|మంది|సభ్యులు|लोग|आश्रित|सदस्य|சார்ந்திருப்போர்|சார்ந்தவர்கள்|பேர்|அடிப்படையினர்|ಅವಲಂಬಿತರು|ಅವಲಂಬಿತರು|ಜನ|आश्रित|अवलंबित|নির্ভরশীল|জন)`, 'i'));
  const depAfterLabel = input.match(new RegExp(`(?:dependants?|dependents?|ఆధారపడినవారు|ఆశ్రితులు|आश्रित|சார்ந்திருப்போர்|சார்ந்தவர்கள்|அவலம்பಿತர்கள்|ಅವಲಂಬಿತರು|अवलंबित|নির্ভরশীল)\\s*(?:is|are|to|=|:)?\\s*${depCountWords}`, 'i'));
  if (noDependantsPattern.test(lower)) {
    record('dependants', '0', `${label('dependants', 'Dependants')}: 0`);
  } else if (depNumBefore) {
    const count = parseSmallCount(depNumBefore[1]);
    if (count != null) record('dependants', String(count), `${label('dependants', 'Dependants')}: ${count}`);
  } else if (depAfterLabel) {
    const count = parseSmallCount(depAfterLabel[1]);
    if (count != null) record('dependants', String(count), `${label('dependants', 'Dependants')}: ${count}`);
  } else {
    let familyCount = 0;
    const hasSpouse = /\b(?:wife|husband|spouse)\b|భార్య|భర్త|पत्नी|पति/i.test(lower);
    const childMatch = lower.match(/\b(\d+|one|two|three|four)?\s*(?:kids?|child|children|sons?|daughters?)\b|పిల్లలు|बच्चे/i);
    const hasParents = /\b(?:both\s+)?parents?\b|\bmother\s+and\s+father\b|తల్లిదండ్రులు|माता[- ]?पिता/i.test(lower);
    const singleParent = /\b(?:mother|father|mom|dad)\b|అమ్మ|నాన్న|माँ|पिता/i.test(lower) && !hasParents;
    if (hasSpouse) familyCount += 1;
    if (childMatch) {
      familyCount += childMatch[1] ? (parseSmallCount(childMatch[1]) ?? 1) : 1;
    }
    if (hasParents) familyCount += 2;
    else if (singleParent) familyCount += 1;

    if (familyCount > 0 && (pendingSlot === 'dependants' || /\bdependant|\bdependent|\bsupport|\brely\b|ఆధార|निर्भर/i.test(lower))) {
      record('dependants', String(familyCount), `${label('dependants', 'Dependants')}: ${familyCount}`);
    } else if (pendingSlot === 'dependants' && !QUESTION_PATTERN.test(input)) {
      if (/^(?:no|none|zero|nobody|not really|nope|ledu|kaadu|nahi)\b|లేదు|కాదు|नहीं/i.test(lower)) {
        record('dependants', '0', `${label('dependants', 'Dependants')}: 0`);
      } else {
        const directCount = parseSmallCount(lower);
        if (directCount != null && directCount >= 0) {
          record('dependants', String(directCount), `${label('dependants', 'Dependants')}: ${directCount}`);
        } else if (/^(?:yes|yeah|yep|avunu|haan)\b|అవును|हाँ/i.test(lower)) {
          fieldsMentioned.push({ key: 'dependants_yes_needs_count', value: true, label: null });
        }
      }
    }
  }

  const hasExplicitFinancialKeyword = /\b(?:income|salary|earn|expenses?|spend|existing|loans?|debt|savings|investments|budget|premium|tenure|term|goal|kharch|aadayam|kamai|karz|bachat)\b|ఆదాయం|ఖర్చు|లోన్|పొదుపు|बचत|आय|खर्च|कर्ज|बजट|வருமானம்|செலவு|கடன்|சேமிப்பு|வரவு|ಆದಾಯ|ಖರ್ಚು|ಸಾಲ|ಉಳಿತಾಯ|उत्पन्न|खर्च|कर्ज|बचत|আয়|আয়|খরচ|ঋণ|সঞ্চয়/i.test(lower);

  // 8. Existing cover
  if (/\bno\s+existing\s+(?:life\s+)?(?:cover|insurance|policy)\b|\b0\s+existing\s+cover\b/i.test(lower)) {
    record('existingCover', '0', `Existing cover: ₹0`);
  } else {
    const existingMatch = input.match(/(?:existing\s+(?:life\s+)?(?:cover|insurance|policy|policies)|already\s+have\s+cover)\s*(?:is|of|worth|about|around|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
    if (existingMatch) {
      const parsed = parseAssessmentAmount(existingMatch[1]);
      if (parsed.amount != null) {
        if (parsed.ambiguous) clarify('existingCover', 'ambiguous-amount');
        else record('existingCover', String(parsed.amount), `Existing cover: ${formatInrPlain(parsed.amount)}`);
      }
    } else if (pendingSlot === 'existingCover' && !hasExplicitFinancialKeyword && !QUESTION_PATTERN.test(input)) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('existingCover', '0', 'Existing cover: ₹0');
      } else {
        const parsed = parseAssessmentAmount(input);
        if (parsed.amount != null) {
          if (parsed.ambiguous) clarify('existingCover', 'ambiguous-amount');
          else record('existingCover', String(parsed.amount), `Existing cover: ${formatInrPlain(parsed.amount)}`);
        }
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
      const parsed = parseAssessmentAmount(loanMatch[1]);
      if (parsed.amount != null) {
        if (parsed.ambiguous) clarify('outstandingLoans', 'ambiguous-amount');
        else record('outstandingLoans', String(parsed.amount), `Outstanding loans: ${formatInrPlain(parsed.amount)}`);
      }
    } else if (pendingSlot === 'outstandingLoans' && !hasExplicitFinancialKeyword && !QUESTION_PATTERN.test(input)) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('outstandingLoans', '0', 'Outstanding loans: ₹0');
      } else {
        const parsed = parseAssessmentAmount(input);
        if (parsed.amount != null) {
          if (parsed.ambiguous) clarify('outstandingLoans', 'ambiguous-amount');
          else record('outstandingLoans', String(parsed.amount), `Outstanding loans: ${formatInrPlain(parsed.amount)}`);
        }
      }
    }
  }

  // 10. Usable savings
  if (/\bno\s+(?:usable\s+)?(?:savings|investments)\b/i.test(lower)) {
    record('usableSavings', '0', 'Usable savings: ₹0');
  } else {
    const savingsMatch = input.match(/(?:usable\s+savings|savings(?:\s+and\s+investments)?|investments)\s*(?:are|is|of|worth|about|around|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b)?)/i);
    if (savingsMatch) {
      const parsed = parseAssessmentAmount(savingsMatch[1]);
      if (parsed.amount != null) {
        if (parsed.ambiguous) clarify('usableSavings', 'ambiguous-amount');
        else record('usableSavings', String(parsed.amount), `Usable savings: ${formatInrPlain(parsed.amount)}`);
      }
    } else if (pendingSlot === 'usableSavings' && !hasExplicitFinancialKeyword && !QUESTION_PATTERN.test(input)) {
      if (/^(?:no|none|zero|nil|nothing|nope)\b/i.test(lower)) {
        record('usableSavings', '0', 'Usable savings: ₹0');
      } else {
        const parsed = parseAssessmentAmount(input);
        if (parsed.amount != null) {
          if (parsed.ambiguous) clarify('usableSavings', 'ambiguous-amount');
          else record('usableSavings', String(parsed.amount), `Usable savings: ${formatInrPlain(parsed.amount)}`);
        }
      }
    }
  }

  // 11. Affordable monthly premium
  const budgetMatch = input.match(/(?:affordable\s+(?:monthly\s+)?premium|premium\s+budget|monthly\s+budget|can\s+afford|can\s+pay|comfortable\s+(?:monthly\s+)?(?:premium|amount)|budget|மாதாந்திர பட்ஜெட்|ತಿಂಗಳ ಬಜೆಟ್|मासिक बजेट|মাসিক বাজেট)\s*(?:is|of|around|about|to|=|:)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lacs?|lac\b|l\b|thousands?|k\b|லட்ச(?:ம்|ங்கள்)?|கோடி|ஆயிரம்|ಲಕ್ಷ(?:ಗಳು)?|ಕೋಟಿ|ಸಾವಿರ|लाख|करोड़|हज़ार|হাজার|লক্ষ|লাখ|কোটি)?)/i);
  if (budgetMatch) {
    const parsed = parseAssessmentAmount(budgetMatch[1]);
    if (parsed.amount != null) {
      if (parsed.ambiguous) clarify('affordableMonthlyPremium', 'ambiguous-amount');
      else record('affordableMonthlyPremium', String(parsed.amount), `Monthly budget: ${formatInrPlain(parsed.amount)}`);
    }
  } else if (pendingSlot === 'affordableMonthlyPremium' && !QUESTION_PATTERN.test(input)) {
    const parsed = parseAssessmentAmount(input);
    if (parsed.amount != null) {
      if (parsed.ambiguous) clarify('affordableMonthlyPremium', 'ambiguous-amount');
      else record('affordableMonthlyPremium', String(parsed.amount), `Monthly budget: ${formatInrPlain(parsed.amount)}`);
    }
  }

  // 12. Desired tenure
  const tenureMatch = input.match(/(?:desired\s+tenure|policy\s+term|tenure|cover\s+term|term|காப்பீட்டு காலம்|பாலிசி காலம்|ಪಾಲಿಸಿ ಅವಧಿ|पॉलिसीचा कालावधी|পলিসির মেয়াদ)\s*(?:is|of|for|to|=|:)?\s*(\d{1,2})\s*(?:years?|yrs?|ஆண்டுகள்|ವರ್ಷ|वर्षे|বছর)?/i)
    || input.match(/\bcover\s+for\s+(\d{1,2})\s*(?:years?|yrs?)\b/i);
  if (tenureMatch) {
    const years = Number(tenureMatch[1]);
    if (years >= 5 && years <= 70) {
      record('desiredTenure', String(years), `Preferred term: ${years} years`);
    } else {
      clarify('desiredTenure');
    }
  } else if (pendingSlot === 'desiredTenure' && !QUESTION_PATTERN.test(input)) {
    const years = parseSmallCount(input);
    if (years != null && years >= 5 && years <= 70) {
      record('desiredTenure', String(years), `Preferred term: ${years} years`);
    } else if (years != null) {
      clarify('desiredTenure');
    }
  }

  // 13. Future life goals (e.g. "goal child education 20 lakh in 2036" or "child college in 2035 for 25 lakh")
  const goalPrefix = '(?:goal|save\\s+for|planning\\s+for|for)';
  const goalName = '([\\p{L}][\\p{L}\\s\\x27-]{2,35}?)';
  const goalAmount = '(?:costing|of|for|worth|செலவு|செலவாக|ವೆಚ್ಚ|खर्च|খরচ)?\\s*' + AMT_GROUP;
  const goalYear = '(?:in|by|లో|లోగా|లోపు|ರಲ್ಲಿ|मध्ये|এ|সালে|க்குள்|இல்|ஆம்)?\\s*(20\\d{2})';
  let goalYearCostMatch = input.match(new RegExp(`${goalPrefix}\\s+${goalName}\\s+${goalAmount}\\s+${goalYear}`, 'iu'))
    || input.match(new RegExp(`${goalPrefix}\\s+${goalName}\\s+(?:in|by|లో|లోగా|లోపు|ರಲ್ಲಿ|मध्ये|এ|সালে|க்குள்)?\\s*(20\\d{2})\\s+${goalAmount}`, 'iu'));
  if (!goalYearCostMatch) {
    const localizedGoalName = '(குழந்தை கல்வி|கல்வி இலக்கு|ಮಕ್ಕಳ ಶಿಕ್ಷಣ|ಶಿಕ್ಷಣ ಗುರಿ|मुलांचे शिक्षण|शिक्षणाचे ध्येय|संतान की पढ़ाई|बच्चों की शिक्षा|बच्चों की पढ़ाई|संतान की शिक्षा|সন্তানের শিক্ষা|শিশুর পড়াশোনা|শিক্ষার লক্ষ্য)';
    goalYearCostMatch = input.match(new RegExp(`${localizedGoalName}\\s+(?:के लिए|க்காக|ಗಾಗಿ|साठी|জন্য)?\\s*${goalAmount}\\s+${goalYear}`, 'iu'))
      || input.match(new RegExp(`${localizedGoalName}\\s+(?:in|by|లో|లోగా|లోపు|ರಲ್ಲಿ|मध्ये|এ|সালে|க்குள்|இல்)?\\s*(20\\d{2})\\s+${goalAmount}`, 'iu'));
  }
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
        label: `${label('goal', 'Life goal')}: ${rawName} (${formatInrPlain(cost)} by ${year})`,
      });
    }
  }

  if (pendingSlot === 'optional_detail' && !QUESTION_PATTERN.test(input)
    && Object.keys(updates).length === 0 && goalUpdates.length === 0
    && parseAssessmentAmount(input).amount != null) {
    clarify('optional_detail', 'unknown-optional-field');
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
    clarifications,
    pendingSlot,
    confirmedYes: pendingSlot === 'dependants' && /^(?:yes|yeah|yep)\b/i.test(lower) && !('dependants' in updates),
    confirmedOptional: pendingSlot === 'confirm_calculate' && /^(?:yes|yeah|yep|sure|ok|okay|please|go ahead|haan|avunu)\b|^(?:हाँ|हां|అవును|ஆம்|ಹೌದು|हो|হ্যাঁ)/i.test(lower),
    declinedOptional: pendingSlot === 'confirm_calculate' && /^(?:no|no thanks|nope|not now|skip|nah)\b|^(?:नहीं|नही|వద్దు|కాదు|வேண்டாம்|இல்லை|ಬೇಡ|नको|না|হবে না)/i.test(lower),
    needsOptionalClarification: pendingSlot === 'optional_detail' && /^(?:yes|yeah|yep|sure|ok|okay)\b|^(?:हाँ|हां|అవును|ஆம்|ಹೌದು|हो|হ্যাঁ)/i.test(lower),
    wantsCalculation:
      /\b(calculate|run\s+(?:the\s+)?(?:assessment|calculation|results?|numbers)|show\s+(?:my\s+)?results?|get\s+my\s+cover)\b/i.test(lower),
  };
}

export function getAssessmentMissingFields(form = {}, language = 'en') {
  const copy = getLocalizedCopy(language);
  const labels = copy.fieldLabels ?? {};
  const fieldLabel = (key, fallback) => labels[key] ?? fallback;
  const missing = [];
  const hasNum = (v) => v !== '' && v != null && Number.isFinite(Number(v));

  if (!hasNum(form.age) || !Number.isInteger(Number(form.age)) || Number(form.age) < 18 || Number(form.age) > 99) {
    missing.push({
      key: 'age',
      prompt: copy.askAge,
      label: `${fieldLabel('age', 'Age')} (18–99)`,
    });
  }
  if (!['Male', 'Female', 'male', 'female'].includes(String(form.gender ?? '').trim())) {
    missing.push({
      key: 'gender',
      prompt: copy.askGender,
      label: `${fieldLabel('gender', 'Gender')} (Male / Female)`,
    });
  }
  if (form.isSmokerConfirmed !== true) {
    missing.push({
      key: 'isSmokerConfirmed',
      prompt: copy.askSmoker,
      label: fieldLabel('smoker', 'Tobacco / smoking status'),
    });
  }
  if (!hasNum(form.annualIncome) || Number(form.annualIncome) < 0) {
    missing.push({
      key: 'annualIncome',
      prompt: copy.askAnnualIncome,
      label: fieldLabel('income', 'Annual income'),
    });
  }
  if (!hasNum(form.monthlyExpenses) || Number(form.monthlyExpenses) < 0) {
    missing.push({
      key: 'monthlyExpenses',
      prompt: copy.askExpenses,
      label: fieldLabel('expenses', 'Monthly household expenses'),
    });
  }
  if (!hasNum(form.dependants) || !Number.isInteger(Number(form.dependants)) || Number(form.dependants) < 0) {
    missing.push({
      key: 'dependants',
      prompt: copy.askDependantCount,
      label: fieldLabel('dependants', 'Number of dependants'),
    });
  }
  return missing;
}

export function isAssessmentStartMessage(message = '') {
  return ASSESSMENT_START_PATTERN.test(String(message ?? '').trim());
}

export function isAssessmentConfirmationMessage(message = '') {
  return /^(?:yes|yeah|yep|sure|ok|okay|please|go ahead|confirm|confirmed|calculate|run it|हाँ|हां|अवश्य|అవును|సరే|గణించండి|ஆம்|ಹೌದು|হ্যাঁ)[!. ]*$/i.test(String(message ?? '').trim());
}

export function isAssessmentDeclineMessage(message = '') {
  return /^(?:no|no thanks|nope|not now|skip|nah|नहीं|नही|వద్దు|కాదు|வேண்டாம்|இல்லை|ಬೇಡ|नको|না|হবে না)[!. ]*$/i.test(String(message ?? '').trim());
}

export function getAssessmentClarification(extraction, language = 'en') {
  const clarification = extraction?.clarifications?.[0];
  if (!clarification) return '';
  const copy = getLocalizedCopy(language);
  const labels = copy.fieldLabels ?? {};
  const labelKey = {
    annualIncome: 'income',
    monthlyExpenses: 'expenses',
    isSmokerConfirmed: 'smoker',
    desiredTenure: 'tenure',
    affordableMonthlyPremium: 'premium',
  }[clarification.field] ?? clarification.field;
  const fieldLabel = labels[labelKey] ?? clarification.field;
  if (clarification.reason === 'ambiguous-amount') return copy.clarifyAmount(fieldLabel);
  if (clarification.reason === 'student-income-unknown') return copy.clarifyStudentIncome;
  if (clarification.reason === 'unknown-optional-field') return copy.clarifyOptionalField;
  return copy.clarifyInvalid(fieldLabel);
}

export function buildAssessmentReviewSummary(form = {}, language = 'en') {
  const copy = getLocalizedCopy(language);
  const labels = copy.fieldLabels ?? {};
  const field = (key, fallback) => labels[key] ?? fallback;
  const value = (raw) => raw === '' || raw == null ? copy.notProvided : String(raw);
  const money = (raw) => raw === '' || raw == null ? copy.notProvided : formatInrPlain(raw);
  const smoker = form.isSmokerConfirmed === true
    ? (form.isSmoker ? copy.smokerYes : copy.smokerNo)
    : copy.notProvided;
  const goals = (Array.isArray(form.goals) ? form.goals : [])
    .filter((goal) => goal && (goal.name?.trim() || goal.targetYear || goal.estimatedAmount))
    .map((goal) => `${goal.name || copy.notProvided} — ${money(goal.estimatedAmount)} (${goal.targetYear || copy.notProvided})`);
  const rows = [
    [field('age', 'Age'), value(form.age)],
    [field('dependants', 'Dependants'), value(form.dependants)],
    [field('income', 'Annual income'), money(form.annualIncome)],
    [field('expenses', 'Monthly expenses'), money(form.monthlyExpenses)],
    [field('gender', 'Gender'), value(form.gender)],
    [field('smoker', 'Tobacco / smoking status'), smoker],
    [field('existingCover', 'Existing life cover'), money(form.existingCover)],
    [field('loans', 'Outstanding loans'), money(form.outstandingLoans)],
    [field('savings', 'Usable savings'), money(form.usableSavings)],
    [field('tenure', 'Desired policy tenure'), form.desiredTenure ? `${form.desiredTenure} ${copy.years}` : copy.notProvided],
    [field('premium', 'Affordable monthly premium'), money(form.affordableMonthlyPremium)],
    [`${field('paymentFrequency', 'Payment frequency')} (${copy.formCurrentValue})`, value(form.paymentFrequency)],
    [field('goal', 'Future life goals'), goals.length ? goals.join('; ') : copy.notProvided],
  ];
  return [
    copy.assessmentReviewHeading,
    ...rows.map(([label, answer]) => `• ${label}: ${answer}`),
    copy.assessmentReviewConfirmation,
  ].join('\n');
}

export function getAssessmentResumePrompt(flow = {}, form = {}, language = 'en') {
  const copy = getLocalizedCopy(language);
  const labels = copy.fieldLabels ?? {};
  const labelKey = {
    annualIncome: 'income',
    monthlyExpenses: 'expenses',
    isSmokerConfirmed: 'smoker',
    desiredTenure: 'tenure',
    affordableMonthlyPremium: 'premium',
  }[flow.pendingField] ?? flow.pendingField;
  const optionalLabel = labels[labelKey] ?? flow.pendingField;
  if (flow.needsClarification && flow.pendingField) return copy.assessmentResumeField(optionalLabel);
  if (flow.status === 'confirming') return copy.assessmentResumeConfirmation;
  if (flow.status === 'optional') {
    if (flow.pendingField && flow.pendingField !== 'optional_detail') {
      return copy.assessmentOptionalFieldQuestion(optionalLabel);
    }
    return flow.pendingField === 'optional_detail' ? copy.askOptionalDetail : copy.assessmentOptionalOffer;
  }
  const missing = getAssessmentMissingFields(form, language);
  const prompt = missing.find(({ key }) => key === flow.pendingField)?.prompt ?? missing[0]?.prompt;
  return prompt ? copy.assessmentResume(prompt) : copy.assessmentOptionalOffer;
}

export function getAssessmentNextPrompt(form = {}, extraction = null, language = 'en') {
  const copy = getLocalizedCopy(language);
  if (extraction?.confirmedOptional || extraction?.needsOptionalClarification) {
    return copy.askOptionalDetail;
  }
  if (extraction?.confirmedYes) {
    return copy.askDependantCount;
  }
  const missingRequired = getAssessmentMissingFields(form, language);
  if (missingRequired.length > 0) {
    return missingRequired[0].prompt;
  }
  return copy.optionalPrompt;
}

export function isAssessmentUpdateMessage(message, extraction, {
  isOnAssessmentRoute = false,
  isRecommendationAsk = false,
} = {}) {
  if (isAssessmentStartMessage(message)) return true;
  const hasMappedValue = Boolean(
    extraction?.fieldsMentioned?.length
    || extraction?.goalUpdates?.length
    || extraction?.clarifications?.length
    || extraction?.confirmedYes
    || extraction?.confirmedOptional
    || extraction?.declinedOptional
    || extraction?.needsOptionalClarification
    || extraction?.wantsCalculation,
  );
  if (!hasMappedValue) return false;
  if (isRecommendationAsk && !extraction?.fieldsMentioned?.length) return false;

  const input = String(message ?? '').toLowerCase();
  const personalCue = /\b(?:i(?:'m| am| have| earn| spend| smoke| don't smoke)|my|we|our|actually|correction)\b|నా|నేను|मेरी|मेरा|मैं|என்|நான்|ನನ್ನ|ನಾನು|माझे|माझा|मी|আমার|আমি/i.test(input);
  const questionCue = QUESTION_PATTERN.test(input);
  if (extraction?.pendingSlot && !questionCue) return true;
  if (personalCue) return true;
  if (questionCue) return false;
  if (isOnAssessmentRoute) return true;
  const fieldCue = /\b(?:age|income|salary|earn|expenses?|spend|dependants?|dependents?|gender|smoker|tobacco|existing cover|insurance|loans?|debt|savings|budget|premium|tenure|term|goal)\b|వయస్సు|ఆదాయం|ఖర్చు|ఆధారపడే|లింగం|ధూమపానం|வருமானம்|செலவு|வயது|ಲಿಂಗ|ಆದಾಯ|ಖರ್ಚು|वय|उत्पन्न|মাসিক খরচ|আয়|লিঙ্গ/i.test(input);
  return extraction.fieldsMentioned.length >= 2 || fieldCue;
}

export function isPersonalizedCalculationQuestion(message = '') {
  const input = String(message ?? '').toLowerCase();
  return /\b(?:my|our)\s+(?:cover|coverage|hlv|needs(?:\s+approach)?|protection\s+gap|gap|calculation|assessment|results?|estimate|income|expenses?|dependants?|profile|premium|plan|recommendation)\b|\bfor me\b|\bbased on my\b|\bthese results\b|\bthis plan (?:was )?recommended\b|\bhow much cover do i need\b|\bwhat (?:is|are) my\b/i.test(input);
}

export function buildSafeExternalChatHistory(history = []) {
  if (!Array.isArray(history)) return [];
  const safe = [];
  let awaitingAssessmentReply = false;
  for (const turn of history.slice(-12)) {
    if (turn?.role === 'assistant' && turn.mode === 'assessment-assistant') {
      awaitingAssessmentReply = true;
      continue;
    }
    if (turn?.role === 'user') {
      const extracted = extractAssessmentFieldsFromText(turn.text ?? '');
      if (awaitingAssessmentReply || extracted.fieldsMentioned.length > 0 || extracted.goalUpdates.length > 0) {
        awaitingAssessmentReply = false;
        continue;
      }
      awaitingAssessmentReply = false;
    }
    if (turn?.role === 'assistant' || turn?.role === 'user') {
      safe.push({ role: turn.role, text: String(turn.text ?? '').slice(0, 320) });
    }
  }
  return safe.slice(-6);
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

    // Extract goal focus (protection / savings / both) across languages
    if (/\b(both|rendu|dono|donon)\b|రెండూ|दोनों/i.test(lower) && (/protection|savings|goal|రక్షణ|పొదుపు|सुरक्षा|बचत/i.test(prevAssistant) || state.inDiscoveryFlow)) {
      state.goalFocus = 'both';
    } else if (/\b(?:protection\s+and\s+savings|savings\s+and\s+protection)\b/i.test(lower)) {
      state.goalFocus = 'both';
    } else if (/\b(?:pure\s+protection|financial\s+protection|just\s+protection|only\s+protection|family\s+protection|term\s+cover)\b|రక్షణ|सुरक्षा/i.test(lower)
      || (/protection,\s*savings|రక్షణ.*పొదుపు|सुरक्षा.*बचत/i.test(prevAssistant) && /\bprotection\b|రక్షణ|सुरक्षा/i.test(lower))) {
      state.goalFocus = 'protection';
    } else if (/\b(?:wealth|savings|investment|invest|child\s+education|retirement)\b|పొదుపు|बचत/i.test(lower)
      && (/protection,\s*savings|రక్షణ.*పొదుపు|सुरक्षा.*बचत/i.test(prevAssistant) || state.inDiscoveryFlow)) {
      state.goalFocus = 'savings';
    }

    // Extract dependants across languages
    if (/\b(?:no\s+dependants?|no\s+one|nobody|none)\b|ఆధారపడేవారు లేరు|कोई निर्भर नहीं/i.test(lower)
      || (/dependants?|ఆధారపడే|निर्भर/i.test(prevAssistant) && /^(?:no|nope|none|0|not yet|ledu|kaadu|nahi)\b|లేదు|కాదు|नहीं/i.test(lower))) {
      state.hasDependants = false;
      state.dependantCount = 0;
    } else if (/dependants?|rely on your income|ఆధారపడే|निर्भर/i.test(prevAssistant) || /\bdependants?\b|\bparents?\b|\bspouse\b|\bwife\b|\bhusband\b|\bchild|\bkids?\b|తల్లిదండ్రులు|మాతాపితా|माता|बच्चे/i.test(lower)) {
      const who = [];
      if (/\bparents?\b|\bmother\b|\bfather\b|తల్లిదండ్రులు|माता/i.test(lower)) who.push('parents');
      if (/\bwife\b|\bhusband\b|\bspouse\b|భార్య|భర్త|पत्नी|पति/i.test(lower)) who.push('spouse');
      if (/\bkids?\b|\bchild(?:ren)?\b|పిల్లలు|बच्चे/i.test(lower)) who.push('children');
      const countMatch = parseSmallCount(lower);
      if (/^(?:yes|yeah|yep|avunu|haan)\b|అవును|हाँ/i.test(lower) || who.length > 0 || (countMatch != null && countMatch > 0)) {
        state.hasDependants = true;
        if (who.length > 0) state.dependantWho = who.join(' & ');
        if (countMatch != null && countMatch > 0) state.dependantCount = countMatch;
        else if (/\bparents\b|తల్లిదండ్రులు|माता/i.test(lower)) state.dependantCount = 2;
      }
    }

    // Extract income across languages
    const incMatch = txt.match(/(?:earn|income|salary|make|package|around|about|aadayam|kamai|ఆదాయం|आय|कमाई)\s*(?:is|of)?\s*((?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(?:crores?|cr\b|lakhs?|lac\b|l\b|thousands?|k\b|లక్ష(?:ల|లు)?|కోట్(?:లు|ి)|కోటి|వేలు|लाख(?:ों)?|करोड़|करोड|हज़ार|हजार|lakshalu|koti)?)/i);
    if (incMatch) {
      const amt = parseIndianAmount(incMatch[1]);
      if (amt != null) state.annualIncome = amt;
    } else if (/annual income|సంవత్సర ఆదాయం|सालाना आय/i.test(prevAssistant)) {
      if (/\b(?:no income|student|0|zero|none|nil|not earning)\b|ఆదాయం లేదు|आय नहीं/i.test(lower)) {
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

export function resolveConversationContext({
  message,
  selectedProductId,
  history = [],
  knowledgeBase,
  language = 'en',
}) {
  const copy = getLocalizedCopy(language);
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
          answer: copy.askProtectionVsSavings(state.age),
          citations: [],
        };
      }
      if (state.hasDependants == null) {
        return {
          handled: true,
          answer: copy.askDependants,
          citations: [],
        };
      }
      if (state.annualIncome == null) {
        return {
          handled: true,
          answer: copy.askIncome,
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
  const isContextualFollowUp = trimmed.split(/\s+/).length <= 14
    && /(?:\b(?:what(?:'s| is) the use|what is the point|what does (?:that|it) mean|why is (?:that|it) important|how does it help me|can you (?:explain|elaborate) (?:that|it)|what should i do next|how does it help me decide)\b|(?:దీని ఉపయోగం ఏమిటి|ఇది ఎందుకు ముఖ్యం|నా కుటుంబానికి ఇది ఎందుకు ముఖ్యం|ఇది నాకు ఎలా సహాయపడుతుంది|సులభంగా వివరించండి|తర్వాత నేను ఏమి చేయాలి)|(?:इसका क्या उपयोग है|इसका क्या मतलब है|मेरे परिवार के लिए यह क्यों महत्वपूर्ण है|यह मेरी मदद कैसे करता है|इसे सरल भाषा में समझाइए|अब मुझे क्या करना चाहिए))/i.test(trimmed);
  const recentAssistant = [...safeHistory].reverse().find((turn) => turn?.role === 'assistant');
  const recentUser = [...safeHistory].reverse().find((turn) => turn?.role === 'user');
  const previousContext = [recentUser?.text, recentAssistant?.text].filter(Boolean).join('\n');
  const priorProduct = Array.isArray(knowledgeBase?.products)
    ? knowledgeBase.products.find((product) => (
      previousContext.toLowerCase().includes(String(product.product_name ?? '').toLowerCase())
      || previousContext.includes(String(product.product_id ?? ''))
    ))
    : null;
  const generalTopics = [
    { pattern: /\b(?:human life value|hlv)\b/i, label: 'Human Life Value (HLV)' },
    { pattern: /\bneeds approach\b/i, label: 'the Needs Approach' },
    { pattern: /\bsum assured\b/i, label: 'sum assured' },
    { pattern: /\bpremiums?\b/i, label: 'insurance premiums' },
    { pattern: /\bdependants?\b/i, label: 'insurance dependants' },
    { pattern: /\blife cover\b/i, label: 'life cover' },
  ];
  const generalTopic = generalTopics.find(({ pattern }) => pattern.test(previousContext));
  let followUpTopic = null;
  if (isContextualFollowUp && priorProduct) {
    followUpTopic = { label: priorProduct.product_name, kind: 'product' };
    effectiveMessage = `Follow-up about the verified product ${priorProduct.product_name}: ${trimmed}. Answer using only verified product evidence.`;
  } else if (isContextualFollowUp && generalTopic) {
    followUpTopic = { label: generalTopic.label, kind: 'general' };
    effectiveMessage = `Follow-up about ${generalTopic.label}, discussed in the previous answer: ${trimmed}. Answer the practical question directly and explain how the concept informs life-cover planning without calculating a personal amount.`;
  } else if (isContextualFollowUp && recentUser) {
    effectiveMessage = `Follow-up to the previous question "${String(recentUser.text).slice(0, 180)}": ${trimmed}. Use the immediately preceding answer as context.`;
  }

  if (isShortFollowUp && safeHistory.length > 0) {
    const lastUserTurn = [...safeHistory].reverse().find((t) => t.role === 'user');
    if (!isContextualFollowUp && lastUserTurn && /\b(explain|simply|simple|more|elaborate|example|why)\b/i.test(trimmed) && !/\bexclusion|rider|benefit|term|eligib\b/i.test(trimmed)) {
      effectiveMessage = `${lastUserTurn.text} (please explain simply with an everyday example)`;
    } else if (!isContextualFollowUp && inferredProductId && /\b(its|it|that plan|them|exclusions?|riders?|benefits?|eligibility|minimum|maximum|death|maturity)\b/i.test(trimmed)) {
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
    followUpTopic,
    history: safeHistory,
    profileState: state,
  };
}
