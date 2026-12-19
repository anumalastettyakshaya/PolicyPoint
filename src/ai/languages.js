export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', nativeLabel: 'English', bcp47: 'en-IN', geminiName: 'English' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', bcp47: 'te-IN', geminiName: 'Telugu (తెలుగు)' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', bcp47: 'hi-IN', geminiName: 'Hindi (हिन्दी)' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', bcp47: 'ta-IN', geminiName: 'Tamil (தமிழ்)' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', bcp47: 'kn-IN', geminiName: 'Kannada (ಕನ್ನಡ)' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', bcp47: 'mr-IN', geminiName: 'Marathi (मराठी)' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', bcp47: 'bn-IN', geminiName: 'Bengali (বাংলা)' },
]);

const CODE_SET = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

export function getLanguageMeta(code = 'en') {
  return SUPPORTED_LANGUAGES.find((item) => item.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function detectSystemDefaultLanguage() {
  try {
    const raw = (typeof navigator !== 'undefined' && (navigator.language || navigator.languages?.[0])) || 'en-IN';
    const short = String(raw).split(/[-_]/)[0].toLowerCase();
    return CODE_SET.has(short) ? short : 'en';
  } catch {
    return 'en';
  }
}

const SCRIPT_PATTERNS = [
  { code: 'te', regex: /[\u0C00-\u0C7F]/ },
  { code: 'ta', regex: /[\u0B80-\u0BFF]/ },
  { code: 'kn', regex: /[\u0C80-\u0CFF]/ },
  { code: 'bn', regex: /[\u0980-\u09FF]/ },
  // Devanagari is shared between Hindi and Marathi; check Marathi cues first
  { code: 'mr', regex: /[\u0900-\u097F]/, clue: /\b(?:माझे|आहे|रुपये|वार्षिक|खर्च|विमा|मराठी)\b|माझं|माझ्या/i },
  { code: 'hi', regex: /[\u0900-\u097F]/ },
];

const ROMANIZED_TE_REGEX = /\b(?:nenu|naa|vayasu|lakshalu|koti|aadayam|kharchu|kharchulu|kutumbam|bima|cheppandi|telugu|avunu|kaadu|kadu|iddaru|mugguru|nelaku|samvatsaram|pelli|pillalu)\b/i;
const ROMANIZED_HI_REGEX = /\b(?:mera|meri|mere|umr|umar|kamai|kharcha|mahine|mahina|saal|parivar|bima|karz|bachat|haan|nahi|nahin|hindi|samjhao|batao|kitna|kitne|do log|mata pita)\b/i;

export function detectLanguageFromText(text, currentLang = 'en') {
  const input = String(text ?? '').trim();
  const safeCurrent = CODE_SET.has(currentLang) ? currentLang : 'en';
  if (!input) return { code: safeCurrent, switched: false };

  // 1. Explicit language switch command
  if (/\b(?:in|speak|switch to|use|explain in|cheppandi|lo)\s+(?:telugu|తెలుగు)\b|తెలుగులో/i.test(input)) {
    return { code: 'te', switched: safeCurrent !== 'te' };
  }
  if (/\b(?:in|speak|switch to|use|explain in|me|mein)\s+(?:hindi|हिन्दी|हिंदी)\b|हिंदी\s*में|हिन्दी\s*में/i.test(input)) {
    return { code: 'hi', switched: safeCurrent !== 'hi' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:tamil|தமிழ்)\b/i.test(input)) {
    return { code: 'ta', switched: safeCurrent !== 'ta' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:kannada|ಕನ್ನಡ)\b/i.test(input)) {
    return { code: 'kn', switched: safeCurrent !== 'kn' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:marathi|मराठी)\b/i.test(input)) {
    return { code: 'mr', switched: safeCurrent !== 'mr' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:bengali|bangla|বাংলা)\b/i.test(input)) {
    return { code: 'bn', switched: safeCurrent !== 'bn' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+english\b|\benglish\s+(?:please|lo|me|mein)\b/i.test(input)) {
    return { code: 'en', switched: safeCurrent !== 'en' };
  }

  // 2. Native script detection
  for (const entry of SCRIPT_PATTERNS) {
    if (entry.regex.test(input)) {
      if (entry.clue && !entry.clue.test(input)) continue;
      return { code: entry.code, switched: safeCurrent !== entry.code };
    }
  }

  // 3. Strong Romanized Telugu / Hindi cues (requires >=1 clear indicator without switching short "no"/"yes")
  if (ROMANIZED_TE_REGEX.test(input)) {
    return { code: 'te', switched: safeCurrent !== 'te' };
  }
  if (ROMANIZED_HI_REGEX.test(input)) {
    return { code: 'hi', switched: safeCurrent !== 'hi' };
  }

  return { code: safeCurrent, switched: false };
}

export function normalizeMultilingualInput(text = '') {
  // Normalize Indic digits (Telugu/Devanagari/Tamil/Kannada/Bengali) to ASCII digits cleanly
  const indicZeroOffsets = [0x0966, 0x09E6, 0x0C66, 0x0CE6, 0x0BE6];
  let out = String(text ?? '');
  for (const base of indicZeroOffsets) {
    for (let d = 0; d <= 9; d += 1) {
      const ch = String.fromCharCode(base + d);
      if (out.includes(ch)) out = out.replaceAll(ch, String(d));
    }
  }
  return out;
}

const MESSAGES = {
  en: {
    greeting: 'Hi! I am Ask Bimu. Ask me about sample insurance plans, simple meanings of insurance terms, or share your age, income, dependants, and expenses to fill your assessment form automatically.',
    closing: 'You’re welcome! Let me know anytime if you want to check a plan, update a detail on your assessment, or explain your results.',
    askProtectionVsSavings: (age) => `${age ? `At age ${age}, I can help narrow down the sample plans. ` : 'Certainly! '}Are you mainly looking for financial protection (supporting family if something happens), long-term savings, or both?`,
    askDependants: 'Understood! Do you have any dependants who rely on your income (for example, parents, spouse, or children)?',
    askIncome: 'Thanks! What is your approximate annual income?',
    askGender: 'What is your gender (Male or Female)? Official sample premium rates use this.',
    askAge: 'How old are you (18–99 years)?',
    askAnnualIncome: 'What is your approximate annual income (enter 0 if currently not earning)?',
    askExpenses: 'About how much are your monthly household expenses?',
    askDependantCount: 'How many people depend on your income (for example, 0, 1, or 2)?',
    askSmoker: 'Do you smoke or use tobacco (yes or no)?',
    assessmentOptionalOffer: 'The required details are ready. Would you like to add optional details such as existing cover, loans, savings, policy term, monthly budget, payment frequency, or a future goal before review? Say yes or no; you can also skip this.',
    assessmentOptionalContinue: 'Would you like to add another optional detail, or should I show your summary for review?',
    assessmentReviewHeading: 'Please review the details collected from you:',
    assessmentReviewConfirmation: 'Reply “yes” to confirm and run the existing coverage calculation, or tell me what to correct. Nothing will be submitted or purchased.',
    assessmentValidationHeading: 'Please correct these details before calculating:',
    assessmentResume: (question) => `We can continue your assessment. ${question}`,
    assessmentResumeConfirmation: 'Your assessment is waiting for review. Reply “yes” to confirm and calculate, or tell me which detail to change.',
    assessmentResumeField: (field) => `Please clarify ${field} so I can continue your assessment.`,
    assessmentOptionalFieldQuestion: (field) => `What is your ${field}?`,
    clarifyAmount: (field) => `I heard a value for ${field}, but its unit is unclear. Please include ₹, a full rupee amount (for example 50,000), or a unit such as lakh or thousand.`,
    clarifyOptionalField: 'I heard an amount, but I’m not sure which optional field it belongs to. Please name the field, such as existing cover, loans, savings, monthly budget, or a future goal.',
    clarifyStudentIncome: 'Being a student does not tell me your income. If you have income, share the annual amount; if you currently have none, say “0”.',
    clarifyInvalid: (field) => `I couldn't validate that ${field} value. Please give it again using the format shown in the assessment form.`,
    askCorrection: 'No calculation has been run. Which detail would you like to correct? You can also reply “yes” to confirm the summary.',
    notProvided: 'Not provided',
    formCurrentValue: 'current form selection',
    smokerYes: 'Smokes / uses tobacco',
    smokerNo: 'Does not smoke / use tobacco',
    years: 'years',
    updatedHeading: 'I updated your "Tell Us About Your Family & Goals" form with these details for you to review:',
    stillRequired: (labels) => `Still needed to auto-calculate (${labels.join(', ')}):`,
    calcCompleteHeading: 'Your assessment form is filled and your live calculation results are now displayed on the page:',
    noPlanMatch: 'No sample plan matched the information and budget provided. Share a monthly budget or correct any details to refresh the recommendations; I will not guess premiums.',
    optionalPrompt: 'Would you like to add any optional details—existing cover, loans, savings, a future goal, policy term, or monthly budget? Share them, say “No thanks,” or ignore this question; your results are already ready. Any blank amounts are treated as zero for this estimate, not as facts about you.',
    askOptionalDetail: 'Sure. Which optional detail would you like to add first: existing cover, loans, savings, a future goal, policy term, or monthly budget?',
    optionalSkipped: 'No problem. I’ll leave the optional details blank and show your summary for review.',
    providerUnavailable: 'Gemini is unavailable right now, and I do not have a verified local answer for this question. Please try again shortly.',
    assistantApiUnavailable: 'The assistant service could not be reached. Please check that the PolicyPoint API is running, then try again.',
    assistantApiUnconfigured: 'Gemini is not configured on the PolicyPoint API. Verified local answers remain available for supported sample facts.',
    productEvidenceMissing: 'I could not find verified sample details for that product question. I will not guess; select a product or check its official policy wording.',
    askProduct: 'Which sample product do you mean? Select a product or include its name so I can check the verified details.',
    completeAssessment: 'I do not have a completed engine result in this chat yet. Open the coverage assessment to calculate your HLV, Needs Approach, and protection gap.',
    navigationLabels: {
      '/': 'Home',
      '/explore': 'Sample Plans',
      '/assess': 'Coverage Assessment',
      '/coverage': 'Coverage Results',
      '/recommendations': 'Recommendations',
      '/advisors': 'Advisor Booking',
      '/life-events': 'Life-Event Simulator',
      '/claims-check': 'Claims Trust Test',
    },
    navigationOpening: (label) => `Opening ${label}.`,
    switchNotice: 'Language switched to English. How can I help you today?',
    fieldLabels: { age: 'Age', gender: 'Gender', smoker: 'Tobacco / smoking status', income: 'Annual income', expenses: 'Monthly expenses', dependants: 'Number of dependants', existingCover: 'Existing life cover', loans: 'Outstanding loans', savings: 'Usable savings', tenure: 'Desired policy tenure', premium: 'Affordable monthly premium', paymentFrequency: 'Payment frequency', goal: 'Future life goals' },
  },
  te: {
    greeting: 'నమస్కారం! నేను Ask Bimu. మీరు బీమా ప్లాన్‌లు, సులభమైన బీమా పదాల అర్థాలు అడగవచ్చు లేదా మీ వయస్సు, ఆదాయం, కుటుంబ సభ్యులు మరియు ఖర్చులు చెబితే నేను మీ అసెస్‌మెంట్ ఫారమ్‌ను ఆటోమేటిక్‌గా నింపుతాను.',
    closing: 'ధన్యవాదాలు! ప్లాన్‌ల గురించి ఇంకేమైనా సందేహాలు ఉన్నా లేదా మీ ఫారమ్ వివరాలు మార్చాలన్నా ఎప్పుడైనా అడగండి.',
    askProtectionVsSavings: (age) => `${age ? `${age} ఏళ్ల వయస్సులో ` : ''}మీరు ప్రధానంగా కుటుంబానికి ఆర్థిక రక్షణ (Protection), దీర్ఘకాల పొదుపు (Savings), లేదా రెండూ కావాలనుకుంటున్నారా?`,
    askDependants: 'సరే అండి! మీ ఆదాయంపై ఆధారపడే కుటుంబ సభ్యులు (తల్లిదండ్రులు, జీవిత భాగస్వామి లేదా పిల్లలు) ఉన్నారా?',
    askIncome: 'ధన్యవాదాలు! మీ సంవత్సర ఆదాయం (Annual income) సుమారుగా ఎంత ఉంటుంది?',
    askGender: 'మీ లింగం (Male / పురుషుడు లేదా Female / స్త్రీ) చెప్పండి. ప్రీమియం రేట్లు దీనిపై ఆధారపడతాయి.',
    askAge: 'మీ వయస్సు ఎంత (18 నుండి 99 సంవత్సరాలు)?',
    askAnnualIncome: 'మీ సంవత్సర ఆదాయం సుమారు ఎంత? (ఆదాయం లేకపోతే 0 అని చెప్పండి)',
    askExpenses: 'మీ నెలవారీ కుటుంబ ఖర్చులు (Monthly expenses) సుమారు ఎంత ఉంటాయి?',
    askDependantCount: 'మీ ఆదాయంపై ఎంతమంది ఆధారపడుతున్నారు? (ఉదాహరణకు: 0, 1, లేదా 2)',
    askSmoker: 'మీరు ధూమపానం లేదా పొగాకు ఉపయోగిస్తారా (అవును / కాదు)?',
    assessmentOptionalOffer: 'అవసరమైన వివరాలు సిద్ధంగా ఉన్నాయి. సమీక్షకు ముందు ఇప్పటికే ఉన్న కవర్, అప్పులు, పొదుపు, పాలసీ కాలం, నెలవారీ బడ్జెట్, చెల్లింపు తరచుదనం లేదా భవిష్యత్ లక్ష్యం వంటి ఐచ్ఛిక వివరాలు జోడించాలనుకుంటున్నారా? అవును లేదా వద్దు అని చెప్పండి; వదిలేయవచ్చు కూడా.',
    assessmentOptionalContinue: 'మరొక ఐచ్ఛిక వివరాన్ని జోడించాలా, లేక సమీక్ష కోసం సారాంశం చూపించనా?',
    assessmentReviewHeading: 'మీరు తెలిపిన వివరాలను ఒకసారి పరిశీలించండి:',
    assessmentReviewConfirmation: 'ధృవీకరించి ప్రస్తుత కవరేజ్ లెక్కను అమలు చేయడానికి “అవును” అని చెప్పండి, లేదా మార్చాల్సిన వివరాన్ని చెప్పండి. ఏదీ సమర్పించబడదు లేదా కొనుగోలు చేయబడదు.',
    assessmentValidationHeading: 'లెక్కించడానికి ముందు ఈ వివరాలను సరిచేయండి:',
    assessmentResume: (question) => `మీ అంచనాను కొనసాగిద్దాం. ${question}`,
    assessmentResumeConfirmation: 'మీ అంచనా సమీక్ష కోసం వేచి ఉంది. లెక్కించడానికి “అవును” అని చెప్పండి లేదా మార్చాల్సిన వివరాన్ని చెప్పండి.',
    assessmentResumeField: (field) => `మీ అంచనాను కొనసాగించడానికి ${field} వివరాన్ని స్పష్టం చేయండి.`,
    assessmentOptionalFieldQuestion: (field) => `మీ ${field} ఎంత?`,
    clarifyAmount: (field) => `${field} విలువ అర్థమైంది, కానీ యూనిట్ స్పష్టంగా లేదు. ₹, పూర్తి రూపాయి మొత్తం (ఉదా. 50,000), లేదా లక్ష/వేలు వంటి యూనిట్‌తో మళ్లీ చెప్పండి.`,
    clarifyOptionalField: 'మొత్తం అర్థమైంది, కానీ అది ఏ ఐచ్ఛిక వివరానికి చెందుతుందో తెలియదు. ఇప్పటికే ఉన్న కవర్, అప్పు, పొదుపు, నెలవారీ బడ్జెట్ లేదా భవిష్యత్ లక్ష్యం అని స్పష్టంగా చెప్పండి.',
    clarifyStudentIncome: 'విద్యార్థి అని చెప్పడం వల్ల ఆదాయం తెలియదు. ఆదాయం ఉంటే వార్షిక మొత్తాన్ని చెప్పండి; ప్రస్తుతం ఆదాయం లేకపోతే “0” అని చెప్పండి.',
    clarifyInvalid: (field) => `${field} విలువను ధృవీకరించలేకపోయాను. అంచనా ఫారమ్‌లో చూపిన విధంగా మళ్లీ చెప్పండి.`,
    askCorrection: 'ఇంకా లెక్కించలేదు. ఏ వివరాన్ని సరిచేయాలి? సారాంశాన్ని ధృవీకరించడానికి “అవును” అని కూడా చెప్పవచ్చు.',
    notProvided: 'తెలియజేయలేదు',
    formCurrentValue: 'ప్రస్తుత ఫారమ్ ఎంపిక',
    smokerYes: 'ధూమపానం / పొగాకు ఉపయోగిస్తారు',
    smokerNo: 'ధూమపానం / పొగాకు ఉపయోగించరు',
    years: 'సంవత్సరాలు',
    updatedHeading: 'మీ "Tell Us About Your Family & Goals" ఫారమ్‌లో ఈ వివరాలను నింపాను — ఒకసారి పరిశీలించండి:',
    stillRequired: (labels) => `లెక్కలు వేయడానికి ఇంకా అవసరమైన వివరాలు (${labels.join(', ')}):`,
    calcCompleteHeading: 'మీ అసెస్‌మెంట్ ఫారమ్ పూర్తయింది మరియు మీ లైవ్ కవరేజ్ ఫలితాలు పేజీలో చూపించబడ్డాయి:',
    noPlanMatch: 'ఇచ్చిన వివరాలు మరియు బడ్జెట్‌కు సరిపోయే నమూనా ప్లాన్ దొరకలేదు. నెలవారీ బడ్జెట్ లేదా సవరణ చెబితే సిఫార్సులను మళ్లీ చూస్తాను; ప్రీమియంలను ఊహించను.',
    optionalPrompt: 'ఇప్పటికే ఉన్న కవర్, అప్పులు, పొదుపు, భవిష్యత్ లక్ష్యం, పాలసీ కాలం లేదా నెలవారీ బడ్జెట్ వివరాలు జోడించాలనుకుంటున్నారా? చెప్పండి, “వద్దు” అనండి లేదా ఈ ప్రశ్నను వదిలేయండి — మీ ఫలితాలు సిద్ధంగా ఉన్నాయి. ఖాళీ మొత్తాలను ఈ అంచనాలో 0గా పరిగణిస్తాం; అవి మీ నిజమైన వివరాలని కాదు.',
    askOptionalDetail: 'సరే. ముందుగా ఏ వివరాన్ని జోడించాలనుకుంటున్నారు — ఇప్పటికే ఉన్న కవర్, అప్పులు, పొదుపు, భవిష్యత్ లక్ష్యం, పాలసీ కాలం లేదా నెలవారీ బడ్జెట్?',
    optionalSkipped: 'సరే. ఐచ్ఛిక వివరాలను ఖాళీగా ఉంచి సమీక్ష కోసం సారాంశం చూపిస్తాను.',
    providerUnavailable: 'ప్రస్తుతం Gemini అందుబాటులో లేదు, ఈ ప్రశ్నకు ధృవీకరించిన స్థానిక సమాధానం కూడా లేదు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    assistantApiUnavailable: 'అసిస్టెంట్ సేవను చేరుకోలేకపోయాను. PolicyPoint API నడుస్తోందో చూసి మళ్లీ ప్రయత్నించండి.',
    assistantApiUnconfigured: 'PolicyPoint APIలో Gemini కాన్ఫిగర్ కాలేదు. నమూనా వివరాలకు ధృవీకరించిన స్థానిక సమాధానాలు అందుబాటులో ఉంటాయి.',
    productEvidenceMissing: 'ఈ ఉత్పత్తి ప్రశ్నకు ధృవీకరించిన నమూనా వివరాలు దొరకలేదు. నేను ఊహించను; ఉత్పత్తిని ఎంచుకోండి లేదా అధికారిక పాలసీ వివరాలను చూడండి.',
    askProduct: 'మీరు ఏ నమూనా ఉత్పత్తి గురించి అడుగుతున్నారు? ధృవీకరించిన వివరాలు చూడటానికి ఉత్పత్తిని ఎంచుకోండి లేదా దాని పేరును చేర్చండి.',
    completeAssessment: 'ఈ చాట్‌లో ఇంకా ఇంజిన్ ఫలితం లేదు. మీ HLV, Needs Approach, ప్రొటెక్షన్ గ్యాప్ లెక్కించడానికి కవరేజ్ అంచనాను తెరవండి.',
    navigationLabels: {
      '/': 'హోమ్',
      '/explore': 'నమూనా ప్లాన్‌లు',
      '/assess': 'కవరేజ్ అంచనా',
      '/coverage': 'కవరేజ్ ఫలితాలు',
      '/recommendations': 'సిఫార్సులు',
      '/advisors': 'సలహాదారు బుకింగ్',
      '/life-events': 'జీవిత సంఘటనల సిమ్యులేటర్',
      '/claims-check': 'క్లెయిమ్స్ ట్రస్ట్ టెస్ట్',
    },
    navigationOpening: (label) => `${label} తెరుస్తున్నాను.`,
    switchNotice: 'భాషను తెలుగుకు మార్చాను. మీరు తెలుగులో లేదా ఇంగ్లీష్‌లో టైప్ చేయవచ్చు లేదా మాట్లాడవచ్చు!',
    fieldLabels: { age: 'వయస్సు', gender: 'లింగం', smoker: 'పొగాకు / ధూమపాన స్థితి', income: 'సంవత్సర ఆదాయం', expenses: 'నెలవారీ ఖర్చులు', dependants: 'ఆధారపడేవారి సంఖ్య', existingCover: 'ఇప్పటికే ఉన్న లైఫ్ కవర్', loans: 'బాకీ అప్పులు', savings: 'ఉపయోగించగల పొదుపు', tenure: 'కావలసిన పాలసీ కాలం', premium: 'భరించగల నెలవారీ ప్రీమియం', paymentFrequency: 'చెల్లింపు తరచుదనం', goal: 'భవిష్యత్ జీవిత లక్ష్యాలు' },
  },
  hi: {
    greeting: 'नमस्ते! मैं Ask Bimu हूँ। आप मुझसे सैंपल बीमा प्लान और आसान शब्दों में उनके नियम पूछ सकते हैं, या अपनी उम्र, सालाना आय, परिवार और महीने का खर्च बताकर अपना फॉर्म अपने-आप भरवा सकते हैं।',
    closing: 'धन्यवाद! यदि आपको किसी प्लान के बारे में पूछना हो या अपनी जानकारी बदलनी हो, तो बेझिझक बताएं।',
    askProtectionVsSavings: (age) => `${age ? `${age} साल की उम्र में ` : ''}क्या आप मुख्य रूप से परिवार की आर्थिक सुरक्षा (Protection), लंबी बचत (Savings), या दोनों चाहते हैं?`,
    askDependants: 'समझ गया! क्या आपके परिवार में कोई सदस्य (माता-पिता, जीवनसाथी या बच्चे) आपकी आय पर निर्भर हैं?',
    askIncome: 'धन्यवाद! आपकी अनुमानित सालाना आय (Annual income) कितनी है?',
    askGender: 'कृपया अपना लिंग बताएं (Male / पुरुष या Female / महिला)। सैंपल प्रीमियम दरों के लिए यह आवश्यक है।',
    askAge: 'आपकी उम्र कितनी है (18 से 99 वर्ष)?',
    askAnnualIncome: 'आपकी अनुमानित सालाना आय कितनी है (यदि आय नहीं है तो 0 लिखें)?',
    askExpenses: 'आपके घर का मासिक खर्च (Monthly expenses) लगभग कितना है?',
    askDependantCount: 'आपकी कमाई पर कितने लोग निर्भर हैं (जैसे 0, 1, या 2)?',
    askSmoker: 'क्या आप धूम्रपान या तंबाकू का उपयोग करते हैं (हाँ / नहीं)?',
    assessmentOptionalOffer: 'ज़रूरी जानकारी तैयार है। समीक्षा से पहले क्या आप पहले से मौजूद कवर, कर्ज़, बचत, पॉलिसी अवधि, मासिक बजट, भुगतान की आवृत्ति या भविष्य का लक्ष्य जैसी वैकल्पिक जानकारी जोड़ना चाहेंगे? हाँ या नहीं कहें; इसे छोड़ भी सकते हैं।',
    assessmentOptionalContinue: 'क्या आप कोई और वैकल्पिक जानकारी जोड़ना चाहेंगे, या मैं समीक्षा के लिए सारांश दिखाऊँ?',
    assessmentReviewHeading: 'कृपया आपके बताए विवरण जाँचें:',
    assessmentReviewConfirmation: 'पुष्टि करके मौजूदा कवरेज गणना चलाने के लिए “हाँ” कहें, या बताएं कि क्या सुधारना है। कुछ भी जमा या खरीदा नहीं जाएगा।',
    assessmentValidationHeading: 'गणना से पहले कृपया ये जानकारी सुधारें:',
    assessmentResume: (question) => `हम आपका आकलन जारी रख सकते हैं। ${question}`,
    assessmentResumeConfirmation: 'आपका आकलन समीक्षा की प्रतीक्षा में है। गणना के लिए “हाँ” कहें या बदलने वाला विवरण बताएं।',
    assessmentResumeField: (field) => `आकलन जारी रखने के लिए कृपया ${field} स्पष्ट करें।`,
    assessmentOptionalFieldQuestion: (field) => `आपका ${field} कितना है?`,
    clarifyAmount: (field) => `${field} की रकम समझ आई, लेकिन इकाई स्पष्ट नहीं है। कृपया ₹, पूरी रुपये की रकम (जैसे 50,000), या लाख/हज़ार जैसी इकाई के साथ बताएं।`,
    clarifyOptionalField: 'रकम समझ आई, लेकिन यह किस वैकल्पिक जानकारी के लिए है, स्पष्ट नहीं है। कृपया मौजूदा कवर, कर्ज़, बचत, मासिक बजट या भविष्य के लक्ष्य का नाम बताएं।',
    clarifyStudentIncome: 'सिर्फ छात्र होने से आपकी आय पता नहीं चलती। आय है तो सालाना रकम बताएं; अभी आय नहीं है तो “0” कहें।',
    clarifyInvalid: (field) => `${field} की इस जानकारी को मान्य नहीं कर पाया। कृपया आकलन फ़ॉर्म में दिखाए गए प्रारूप में फिर बताएं।`,
    askCorrection: 'अभी कोई गणना नहीं हुई है। आप कौन-सी जानकारी सुधारना चाहेंगे? सारांश की पुष्टि के लिए “हाँ” भी कह सकते हैं।',
    notProvided: 'नहीं बताया',
    formCurrentValue: 'फ़ॉर्म में अभी चुना हुआ विकल्प',
    smokerYes: 'धूम्रपान / तंबाकू का उपयोग करते हैं',
    smokerNo: 'धूम्रपान / तंबाकू का उपयोग नहीं करते',
    years: 'वर्ष',
    updatedHeading: 'मैंने आपके "Tell Us About Your Family & Goals" फॉर्म में ये विवरण भर दिए हैं (आप जांच सकते हैं):',
    stillRequired: (labels) => `रिज़ल्ट निकालने के लिए अभी ये ज़रूरी जानकारी बाकी है (${labels.join(', ')}):`,
    calcCompleteHeading: 'आपका फॉर्म भर गया है और आपके लाइव कवरेज रिज़ल्ट पेज पर दिखा दिए गए हैं:',
    noPlanMatch: 'दी गई जानकारी और बजट के अनुसार कोई सैंपल प्लान नहीं मिला। मासिक बजट या सही की हुई जानकारी बताएं, मैं सुझाव फिर से देखूँगा; प्रीमियम का अनुमान नहीं लगाऊँगा।',
    optionalPrompt: 'क्या आप पहले से मौजूद कवर, कर्ज़, बचत, भविष्य का लक्ष्य, पॉलिसी अवधि या मासिक बजट जोड़ना चाहेंगे? बताएं, “नहीं” कहें या इस सवाल को छोड़ दें — आपके नतीजे तैयार हैं। खाली रकम इस अनुमान में 0 मानी जाती है, आपकी असली जानकारी नहीं।',
    askOptionalDetail: 'ठीक है। पहले कौन-सी वैकल्पिक जानकारी जोड़ना चाहेंगे: मौजूदा कवर, कर्ज़, बचत, भविष्य का लक्ष्य, पॉलिसी अवधि या मासिक बजट?',
    optionalSkipped: 'ठीक है। वैकल्पिक जानकारी खाली रखकर समीक्षा के लिए सारांश दिखाऊँगा।',
    providerUnavailable: 'अभी Gemini उपलब्ध नहीं है और इस सवाल का कोई सत्यापित स्थानीय जवाब भी नहीं मिला। कृपया थोड़ी देर बाद फिर कोशिश करें।',
    assistantApiUnavailable: 'असिस्टेंट सेवा से संपर्क नहीं हो पाया। कृपया PolicyPoint API चालू होने की जाँच करके फिर कोशिश करें।',
    assistantApiUnconfigured: 'PolicyPoint API पर Gemini कॉन्फ़िगर नहीं है। उपलब्ध सैंपल तथ्यों के सत्यापित स्थानीय जवाब फिर भी मिल सकते हैं।',
    productEvidenceMissing: 'इस उत्पाद के सवाल के लिए सत्यापित सैंपल जानकारी नहीं मिली। मैं अनुमान नहीं लगाऊँगा; उत्पाद चुनें या उसकी आधिकारिक पॉलिसी देखें।',
    askProduct: 'आप किस सैंपल उत्पाद की बात कर रहे हैं? सत्यापित जानकारी देखने के लिए उत्पाद चुनें या उसका नाम लिखें।',
    completeAssessment: 'इस चैट में अभी इंजन का पूरा नतीजा उपलब्ध नहीं है। HLV, Needs Approach और कवरेज गैप निकालने के लिए कवरेज आकलन खोलें।',
    navigationLabels: {
      '/': 'होम',
      '/explore': 'सैंपल प्लान',
      '/assess': 'कवरेज आकलन',
      '/coverage': 'कवरेज नतीजे',
      '/recommendations': 'सुझाव',
      '/advisors': 'सलाहकार बुकिंग',
      '/life-events': 'जीवन-घटना सिम्युलेटर',
      '/claims-check': 'क्लेम्स ट्रस्ट टेस्ट',
    },
    navigationOpening: (label) => `${label} खोल रहा हूँ।`,
    switchNotice: 'भाषा हिन्दी में बदल दी गई है। आप हिन्दी या अंग्रेज़ी में लिख या बोल सकते हैं!',
    fieldLabels: { age: 'उम्र', gender: 'लिंग', smoker: 'तंबाकू / धूम्रपान स्थिति', income: 'सालाना आय', expenses: 'मासिक खर्च', dependants: 'आश्रितों की संख्या', existingCover: 'मौजूदा जीवन बीमा कवर', loans: 'बकाया कर्ज़', savings: 'उपयोग योग्य बचत', tenure: 'वांछित पॉलिसी अवधि', premium: 'किफ़ायती मासिक प्रीमियम', paymentFrequency: 'भुगतान की आवृत्ति', goal: 'भविष्य के जीवन लक्ष्य' },
  },
  ta: {
    greeting: 'வணக்கம்! நான் Ask Bimu. மாதிரி காப்பீட்டுத் திட்டங்களைப் பற்றி கேளுங்கள் அல்லது உங்கள் வயது, வருமானம், குடும்பத்தினர் மற்றும் செலவுகளைச் சொன்னால் மதிப்பீட்டு படிவத்தை நிரப்புவேன்.',
    closing: 'நன்றி! திட்டம், படிவ விவரங்கள் அல்லது முடிவுகள் பற்றி மேலும் கேட்கலாம்.',
    askProtectionVsSavings: (age) => `${age ? `${age} வயதில் ` : ''}உங்கள் குடும்பத்திற்கான பாதுகாப்பு, நீண்டகால சேமிப்பு அல்லது இரண்டும் வேண்டுமா?`,
    askDependants: 'உங்கள் வருமானத்தை நம்பி வாழும் குடும்பத்தினர் எத்தனை பேர்?',
    askIncome: 'உங்கள் ஆண்டு வருமானம் தோராயமாக எவ்வளவு?',
    askGender: 'உங்கள் பாலினம் என்ன (Male அல்லது Female)? மாதிரி கட்டண விகிதங்களைப் பொருத்த இது தேவை.',
    askAge: 'உங்கள் வயது என்ன (18–99)?',
    askAnnualIncome: 'உங்கள் ஆண்டு வருமானம் எவ்வளவு? வருமானம் இல்லையெனில் 0 என்று சொல்லுங்கள்.',
    askExpenses: 'உங்கள் குடும்பத்தின் மாதச் செலவு தோராயமாக எவ்வளவு?',
    askDependantCount: 'உங்கள் வருமானத்தை நம்பி எத்தனை பேர் உள்ளனர் (0, 1 அல்லது 2 போன்ற எண்ணிக்கை)?',
    askSmoker: 'நீங்கள் புகைபிடிக்கிறீர்களா அல்லது புகையிலை பயன்படுத்துகிறீர்களா (ஆம் / இல்லை)?',
    updatedHeading: 'உங்கள் மதிப்பீட்டு படிவத்தில் இந்த விவரங்களைச் சேர்த்துள்ளேன். சரிபார்க்கவும்:',
    stillRequired: (labels) => `கணக்கிட இன்னும் தேவை: ${labels.join(', ')}.`,
    calcCompleteHeading: 'படிவம் நிரப்பப்பட்டது. கணக்கீட்டு முடிவுகள் இப்போது காட்டப்படுகின்றன:',
    noPlanMatch: 'கொடுத்த விவரங்கள் மற்றும் பட்ஜெட்டுக்கு ஏற்ற மாதிரி திட்டம் இல்லை. மாதாந்திர பட்ஜெட் அல்லது திருத்தத்தைச் சொன்னால் பரிந்துரைகளை மீண்டும் பார்க்கிறேன்; பிரீமியத்தை ஊகிக்க மாட்டேன்.',
    optionalPrompt: 'ஏற்கனவே உள்ள காப்பீடு, கடன், சேமிப்பு, எதிர்கால இலக்கு, பாலிசி காலம் அல்லது மாத பட்ஜெட்டைச் சேர்க்க விரும்புகிறீர்களா? விவரம் சொல்லுங்கள், “வேண்டாம்” என்று சொல்லுங்கள் அல்லது இதைத் தவிர்க்கலாம் — முடிவுகள் தயாராக உள்ளன. காலி தொகைகள் இந்த மதிப்பீட்டில் 0 எனக் கருதப்படும்; அவை உங்கள் உண்மையான விவரங்கள் அல்ல.',
    askOptionalDetail: 'சரி. முதலில் எந்த விருப்ப விவரத்தைச் சேர்க்க விரும்புகிறீர்கள்: ஏற்கனவே உள்ள காப்பீடு, கடன், சேமிப்பு, எதிர்கால இலக்கு, பாலிசி காலம் அல்லது மாத பட்ஜெட்?',
    optionalSkipped: 'சரி. விருப்ப விவரங்களை காலியாக வைத்து தற்போதைய முடிவுகளைத் தொடர்கிறேன். எப்போது வேண்டுமானாலும் புதுப்பிக்கலாம்.',
    switchNotice: 'மொழி தமிழாக மாற்றப்பட்டது. தமிழிலோ ஆங்கிலத்திலோ எழுதலாம் அல்லது பேசலாம்.',
    fieldLabels: { age: 'வயது', gender: 'பாலினம்', smoker: 'புகையிலை நிலை', income: 'ஆண்டு வருமானம்', expenses: 'மாதச் செலவு', dependants: 'சார்ந்திருப்போர் எண்ணிக்கை' },
  },
  kn: {
    greeting: 'ನಮಸ್ಕಾರ! ನಾನು Ask Bimu. ಮಾದರಿ ವಿಮಾ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ ಅಥವಾ ವಯಸ್ಸು, ಆದಾಯ, ಕುಟುಂಬದವರು ಮತ್ತು ಖರ್ಚುಗಳನ್ನು ತಿಳಿಸಿದರೆ ಮೌಲ್ಯಮಾಪನ ಫಾರ್ಮ್ ತುಂಬುತ್ತೇನೆ.',
    closing: 'ಧನ್ಯವಾದಗಳು! ಯೋಜನೆ, ಫಾರ್ಮ್ ವಿವರಗಳು ಅಥವಾ ಫಲಿತಾಂಶಗಳ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು ಕೇಳಬಹುದು.',
    askProtectionVsSavings: (age) => `${age ? `${age} ವರ್ಷ ವಯಸ್ಸಿನಲ್ಲಿ ` : ''}ಕುಟುಂಬದ ರಕ್ಷಣೆ, ದೀರ್ಘಕಾಲದ ಉಳಿತಾಯ ಅಥವಾ ಎರಡೂ ಬೇಕೇ?`,
    askDependants: 'ನಿಮ್ಮ ಆದಾಯವನ್ನು ಅವಲಂಬಿಸಿರುವ ಕುಟುಂಬದವರು ಎಷ್ಟು ಜನ?',
    askIncome: 'ನಿಮ್ಮ ಅಂದಾಜು ವಾರ್ಷಿಕ ಆದಾಯ ಎಷ್ಟು?',
    askGender: 'ನಿಮ್ಮ ಲಿಂಗ ಯಾವುದು (Male ಅಥವಾ Female)? ಮಾದರಿ ಪ್ರೀಮಿಯಂ ದರಗಳಿಗೆ ಇದು ಅಗತ್ಯ.',
    askAge: 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು (18–99)?',
    askAnnualIncome: 'ನಿಮ್ಮ ವಾರ್ಷಿಕ ಆದಾಯ ಎಷ್ಟು? ಆದಾಯವಿಲ್ಲದಿದ್ದರೆ 0 ಎಂದು ಹೇಳಿ.',
    askExpenses: 'ನಿಮ್ಮ ಕುಟುಂಬದ ತಿಂಗಳ ಖರ್ಚು ಅಂದಾಜು ಎಷ್ಟು?',
    askDependantCount: 'ನಿಮ್ಮ ಆದಾಯವನ್ನು ಎಷ್ಟು ಜನ ಅವಲಂಬಿಸಿದ್ದಾರೆ (ಉದಾ. 0, 1 ಅಥವಾ 2)?',
    askSmoker: 'ನೀವು ಧೂಮಪಾನ ಮಾಡುತ್ತೀರಾ ಅಥವಾ ತಂಬಾಕು ಬಳಸುತ್ತೀರಾ (ಹೌದು / ಇಲ್ಲ)?',
    updatedHeading: 'ನಿಮ್ಮ ಮೌಲ್ಯಮಾಪನ ಫಾರ್ಮ್‌ಗೆ ಈ ವಿವರಗಳನ್ನು ಸೇರಿಸಿದ್ದೇನೆ. ಪರಿಶೀಲಿಸಿ:',
    stillRequired: (labels) => `ಲೆಕ್ಕಿಸಲು ಇನ್ನೂ ಬೇಕಾದವು: ${labels.join(', ')}.`,
    calcCompleteHeading: 'ಫಾರ್ಮ್ ತುಂಬಿದೆ. ಲೆಕ್ಕಾಚಾರದ ಫಲಿತಾಂಶಗಳು ಈಗ ಕಾಣುತ್ತವೆ:',
    noPlanMatch: 'ನೀಡಿದ ವಿವರಗಳು ಮತ್ತು ಬಜೆಟ್‌ಗೆ ಹೊಂದುವ ಮಾದರಿ ಯೋಜನೆ ಸಿಗಲಿಲ್ಲ. ತಿಂಗಳ ಬಜೆಟ್ ಅಥವಾ ತಿದ್ದುಪಡಿ ತಿಳಿಸಿದರೆ ಶಿಫಾರಸುಗಳನ್ನು ಮತ್ತೆ ಪರಿಶೀಲಿಸುತ್ತೇನೆ; ಪ್ರೀಮಿಯಂ ಊಹಿಸುವುದಿಲ್ಲ.',
    optionalPrompt: 'ಈಗಿರುವ ವಿಮೆ, ಸಾಲ, ಉಳಿತಾಯ, ಭವಿಷ್ಯದ ಗುರಿ, ಪಾಲಿಸಿ ಅವಧಿ ಅಥವಾ ತಿಂಗಳ ಬಜೆಟ್ ಸೇರಿಸಲು ಬಯಸುವಿರಾ? ವಿವರಿಸಿ, “ಬೇಡ” ಎಂದು ಹೇಳಿ ಅಥವಾ ಈ ಪ್ರಶ್ನೆಯನ್ನು ಬಿಟ್ಟುಬಿಡಿ — ಫಲಿತಾಂಶ ಸಿದ್ಧವಾಗಿದೆ. ಖಾಲಿ ಮೊತ್ತಗಳನ್ನು ಈ ಅಂದಾಜಿನಲ್ಲಿ 0 ಎಂದು ಪರಿಗಣಿಸಲಾಗುತ್ತದೆ; ಅದು ನಿಮ್ಮ ನಿಜವಾದ ಮಾಹಿತಿ ಎಂದಲ್ಲ.',
    askOptionalDetail: 'ಸರಿ. ಮೊದಲು ಯಾವ ಐಚ್ಛಿಕ ವಿವರ ಸೇರಿಸಬೇಕು: ಈಗಿರುವ ವಿಮೆ, ಸಾಲ, ಉಳಿತಾಯ, ಭವಿಷ್ಯದ ಗುರಿ, ಪಾಲಿಸಿ ಅವಧಿ ಅಥವಾ ತಿಂಗಳ ಬಜೆಟ್?',
    optionalSkipped: 'ಸರಿ. ಐಚ್ಛಿಕ ವಿವರಗಳನ್ನು ಖಾಲಿ ಬಿಟ್ಟು ಈಗಿನ ಫಲಿತಾಂಶವನ್ನು ಮುಂದುವರಿಸುತ್ತೇನೆ. ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಾಯಿಸಬಹುದು.',
    switchNotice: 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಬರೆಯಬಹುದು ಅಥವಾ ಮಾತನಾಡಬಹುದು.',
    fieldLabels: { age: 'ವಯಸ್ಸು', gender: 'ಲಿಂಗ', smoker: 'ತಂಬಾಕು ಬಳಕೆ', income: 'ವಾರ್ಷಿಕ ಆದಾಯ', expenses: 'ತಿಂಗಳ ಖರ್ಚು', dependants: 'ಅವಲಂಬಿತರ ಸಂಖ್ಯೆ' },
  },
  mr: {
    greeting: 'नमस्कार! मी Ask Bimu आहे. नमुना विमा योजनांबद्दल विचारा किंवा वय, उत्पन्न, कुटुंब आणि खर्च सांगितल्यास मी मूल्यांकन फॉर्म भरेन.',
    closing: 'धन्यवाद! योजना, फॉर्ममधील माहिती किंवा निकालांबद्दल आणखी विचारू शकता.',
    askProtectionVsSavings: (age) => `${age ? `${age} वयात ` : ''}तुम्हाला कुटुंबासाठी आर्थिक संरक्षण, दीर्घकालीन बचत की दोन्ही हवे आहेत?`,
    askDependants: 'तुमच्या उत्पन्नावर किती कुटुंबीय अवलंबून आहेत?',
    askIncome: 'तुमचे अंदाजे वार्षिक उत्पन्न किती आहे?',
    askGender: 'तुमचे लिंग काय (Male किंवा Female)? नमुना प्रीमियम दरांसाठी हे आवश्यक आहे.',
    askAge: 'तुमचे वय किती आहे (18–99)?',
    askAnnualIncome: 'तुमचे वार्षिक उत्पन्न किती? उत्पन्न नसल्यास 0 सांगा.',
    askExpenses: 'तुमच्या घराचा अंदाजे मासिक खर्च किती आहे?',
    askDependantCount: 'तुमच्या उत्पन्नावर किती जण अवलंबून आहेत (उदा. 0, 1 किंवा 2)?',
    askSmoker: 'तुम्ही धूम्रपान करता किंवा तंबाखू वापरता का (हो / नाही)?',
    updatedHeading: 'तुमच्या मूल्यांकन फॉर्ममध्ये ही माहिती भरली आहे. कृपया तपासा:',
    stillRequired: (labels) => `हिशोबासाठी अजून आवश्यक: ${labels.join(', ')}.`,
    calcCompleteHeading: 'फॉर्म भरला आहे. गणनेचे निकाल आता दाखवले आहेत:',
    noPlanMatch: 'दिलेल्या माहितीनुसार आणि बजेटनुसार नमुना योजना जुळली नाही. मासिक बजेट किंवा दुरुस्त माहिती दिल्यास सूचना पुन्हा तपासेन; प्रीमियमचा अंदाज लावणार नाही.',
    optionalPrompt: 'आधीचा विमा, कर्ज, बचत, भविष्यातील ध्येय, पॉलिसीचा कालावधी किंवा मासिक बजेट जोडायचे आहे का? माहिती द्या, “नको” म्हणा किंवा हा प्रश्न सोडा — निकाल तयार आहेत. रिकाम्या रकमा या अंदाजात 0 धरल्या जातील; ती तुमची खरी माहिती आहे असा अर्थ नाही.',
    askOptionalDetail: 'ठीक आहे. आधी कोणती ऐच्छिक माहिती जोडायची: आधीचा विमा, कर्ज, बचत, भविष्यातील ध्येय, पॉलिसीचा कालावधी की मासिक बजेट?',
    optionalSkipped: 'ठीक आहे. ऐच्छिक माहिती रिकामी ठेवून सध्याचे निकाल तसेच ठेवतो. नंतर कधीही बदलू शकता.',
    switchNotice: 'भाषा मराठीत बदलली आहे. मराठी किंवा इंग्रजीत लिहा किंवा बोला.',
    fieldLabels: { age: 'वय', gender: 'लिंग', smoker: 'तंबाखू वापर', income: 'वार्षिक उत्पन्न', expenses: 'मासिक खर्च', dependants: 'अवलंबितांची संख्या' },
  },
  bn: {
    greeting: 'নমস্কার! আমি Ask Bimu। নমুনা বিমা পরিকল্পনা সম্পর্কে জিজ্ঞাসা করুন, অথবা বয়স, আয়, পরিবার ও খরচ জানালে আমি মূল্যায়ন ফর্ম পূরণ করব।',
    closing: 'ধন্যবাদ! পরিকল্পনা, ফর্মের তথ্য বা ফলাফল নিয়ে আরও প্রশ্ন করতে পারেন।',
    askProtectionVsSavings: (age) => `${age ? `${age} বছর বয়সে ` : ''}আপনি পরিবারের আর্থিক সুরক্ষা, দীর্ঘমেয়াদি সঞ্চয়, নাকি দুটোই চান?`,
    askDependants: 'আপনার আয়ের ওপর কতজন পরিবারের সদস্য নির্ভরশীল?',
    askIncome: 'আপনার আনুমানিক বার্ষিক আয় কত?',
    askGender: 'আপনার লিঙ্গ কী (Male বা Female)? নমুনা প্রিমিয়াম হার বেছে নিতে এটি দরকার।',
    askAge: 'আপনার বয়স কত (18–99)?',
    askAnnualIncome: 'আপনার বার্ষিক আয় কত? আয় না থাকলে 0 বলুন।',
    askExpenses: 'আপনার পরিবারের আনুমানিক মাসিক খরচ কত?',
    askDependantCount: 'আপনার আয়ের ওপর কতজন নির্ভরশীল (যেমন 0, 1 বা 2)?',
    askSmoker: 'আপনি কি ধূমপান করেন বা তামাক ব্যবহার করেন (হ্যাঁ / না)?',
    updatedHeading: 'আপনার মূল্যায়ন ফর্মে এই তথ্য যোগ করেছি। একবার দেখে নিন:',
    stillRequired: (labels) => `হিসাব করতে এখনও দরকার: ${labels.join(', ')}।`,
    calcCompleteHeading: 'ফর্ম পূরণ হয়েছে। হিসাবের ফলাফল এখন দেখানো হচ্ছে:',
    noPlanMatch: 'দেওয়া তথ্য ও বাজেটের সঙ্গে মেলে এমন নমুনা পরিকল্পনা পাওয়া যায়নি। মাসিক বাজেট বা সংশোধিত তথ্য দিলে সুপারিশ আবার দেখব; প্রিমিয়াম অনুমান করব না।',
    optionalPrompt: 'আগের বিমা, ঋণ, সঞ্চয়, ভবিষ্যৎ লক্ষ্য, পলিসির মেয়াদ বা মাসিক বাজেট যোগ করতে চান? তথ্য দিন, “না” বলুন, অথবা প্রশ্নটি এড়িয়ে যান — ফলাফল তৈরি আছে। খালি অঙ্ক এই অনুমানে 0 ধরা হবে; তা আপনার আসল তথ্য নয়।',
    askOptionalDetail: 'ঠিক আছে। আগে কোন ঐচ্ছিক তথ্য যোগ করবেন: আগের বিমা, ঋণ, সঞ্চয়, ভবিষ্যৎ লক্ষ্য, পলিসির মেয়াদ, নাকি মাসিক বাজেট?',
    optionalSkipped: 'ঠিক আছে। ঐচ্ছিক তথ্য খালি রেখে বর্তমান ফলাফলই রাখছি। পরে যেকোনো সময় আপডেট করতে পারেন।',
    switchNotice: 'ভাষা বাংলায় বদলানো হয়েছে। বাংলায় বা ইংরেজিতে লিখুন অথবা বলুন।',
    fieldLabels: { age: 'বয়স', gender: 'লিঙ্গ', smoker: 'তামাক ব্যবহারের তথ্য', income: 'বার্ষিক আয়', expenses: 'মাসিক খরচ', dependants: 'নির্ভরশীলের সংখ্যা' },
  },
};

export function getLocalizedCopy(lang = 'en') {
  return MESSAGES[lang] ?? MESSAGES.en;
}

const SUGGESTION_COPY = {
  en: {
    general: ['How does term insurance protect a family?', 'What does sum assured mean?', 'Where can I explore sample plans?', 'How do I calculate my cover?'],
    benefits: (name) => `What benefits does ${name} list?`,
    exclusions: (name) => `What exclusions does ${name} list?`,
    calculation: 'Explain my protection gap.',
  },
  hi: {
    general: ['टर्म इंश्योरेंस परिवार की सुरक्षा कैसे करता है?', 'सम एश्योर्ड का क्या मतलब है?', 'मैं सैंपल प्लान कहाँ देख सकता हूँ?', 'मैं अपना कवरेज आकलन कैसे करूँ?'],
    benefits: (name) => `${name} में कौन-से लाभ दिए गए हैं?`,
    exclusions: (name) => `${name} में कौन-से अपवाद दिए गए हैं?`,
    calculation: 'मेरे कवरेज गैप को समझाइए।',
  },
  te: {
    general: ['టర్మ్ ఇన్సూరెన్స్ కుటుంబానికి ఎలా రక్షణ ఇస్తుంది?', 'సమ్ అష్యూర్డ్ అంటే ఏమిటి?', 'నమూనా ప్లాన్‌లను ఎక్కడ చూడగలను?', 'నా కవరేజ్ అంచనాను ఎలా చేయాలి?'],
    benefits: (name) => `${name}లో ఏ ప్రయోజనాలు ఉన్నాయి?`,
    exclusions: (name) => `${name}లో ఏ మినహాయింపులు ఉన్నాయి?`,
    calculation: 'నా ప్రొటెక్షన్ గ్యాప్‌ను వివరించండి.',
  },
};

export function getSuggestedQuestions(language = 'en', {
  selectedProductName = null,
  hasCalculationResult = false,
} = {}) {
  const copy = SUGGESTION_COPY[language] ?? SUGGESTION_COPY.en;
  const suggestions = [...copy.general];
  if (selectedProductName) {
    suggestions.splice(2, 0, copy.benefits(selectedProductName), copy.exclusions(selectedProductName));
  }
  if (hasCalculationResult) suggestions.push(copy.calculation);
  return suggestions;
}

export function getSuggestedQuestionsLabel(language = 'en') {
  return ({
    en: 'Suggested questions',
    hi: 'सुझाए गए सवाल',
    te: 'సూచించిన ప్రశ్నలు',
  })[language] ?? 'Suggested questions';
}

const MULTILINGUAL_GLOSSARY_HINTS = [
  [/టర్మ్|టెర్మ్|टर्म|मीयादी|కాలపరిమితి/i, 'term life insurance'],
  [/హోల్\s*లైఫ్|సంపూర్ణ జీవిత|संपूर्ण जीवन|होल लाइफ/i, 'whole life'],
  [/ఎండోమెంట్|एंडोमेंट/i, 'endowment'],
  [/యూలిప్|యూనిట్ లింక్డ్|यूलिप|फंड|ఫండ్స్/i, 'ulip funds charges'],
  [/ప్రీమియం|प्रीमियम|किस्त/i, 'premium'],
  [/సమ్ అష్యూర్డ్|హామీ మొత్తం|बीमा राशि|सम एश्योर्ड/i, 'sum assured'],
  [/రైడర్|రైడర్లు|राइडर/i, 'rider riders'],
  [/నామినీ|నెరవేర్చు|नॉमिनी/i, 'nominee'],
  [/క్లెయిమ్|దావా|क्लेम/i, 'claim'],
  [/మినహాయింపు|एक्सक्लूजन|అపవాదులు/i, 'exclusions'],
  [/డెత్ బెనిఫిట్|మరణ ప్రయోజనం|मृत्यु लाभ/i, 'death benefit'],
  [/మెచ్యూరిటీ|परिपक्वता/i, 'maturity benefit'],
  [/సరెండర్|లాక్.?ఇన్|सरेंडर|लॉक.?इन/i, 'surrender lock in'],
  [/బోనస్|बोनस/i, 'bonus'],
  [/హ్యూమన్ లైఫ్|మానవ జీవిత విలువ|मानव जीवन मूल्य|hlv/i, 'human life value hlv'],
  [/నీడ్స్ అప్రోచ్|जरूरत|अवश्यकता/i, 'needs approach'],
  [/అర్హత|పాత్రత|योग्यता|पात्रता/i, 'eligibility'],
  [/సలహాదారు|సలహాదారులు|सलाहकार|अडवाइज़र/i, 'advisor advisors consultation'],
  [/ప్లాన్|పథకం|పథకాలు|प्लान|योजना|బీమా|बीमा/i, 'plans insurance'],
];

export function expandMultilingualSearchTerms(question = '') {
  const raw = String(question ?? '').trim();
  const hints = [];
  for (const [pattern, english] of MULTILINGUAL_GLOSSARY_HINTS) {
    if (pattern.test(raw)) hints.push(english);
  }
  return hints.length ? `${raw} (${hints.join(' ')})` : raw;
}

export function isPureLanguageSwitchRequest(question = '') {
  const cleaned = String(question ?? '').trim();
  if (cleaned.length > 60) return false;
  return /^(?:please\s+)?(?:speak|talk|reply|switch|change|use|respond|explain)?\s*(?:to|in)?\s*(?:telugu|తెలుగు|తెలుగులో|hindi|हिन्दी|हिंदी|हिंदी में|हिन्दी में|tamil|தமிழ்|kannada|ಕನ್ನಡ|marathi|मराठी|bengali|বাংলা|english)(?:\s+(?:please|lo|cheppandi|me|mein|bolo))?[!. ?]*$/i.test(cleaned);
}

const LOCALIZED_GLOSSARY = {
  te: {
    'sum assured': 'సమ్ అష్యూర్డ్ (Sum Assured) అంటే: పాలసీ అమలులో ఉన్నప్పుడు పాలసీదారునికి ఏదైనా జరిగితే, బీమా కంపెనీ కుటుంబానికి/నామినీకి చెల్లించే హామీ మొత్తం (పాలసీ షరతులకు లోబడి).',
    'human life value': 'హ్యూమన్ లైఫ్ వాల్యూ (HLV) అంటే: మీరు పనిచేసే సంవత్సరాల్లో మీ కుటుంబానికి అందించే ఆదాయాన్ని బట్టి మీకు ఎంత బీమా రక్షణ అవసరమో లెక్కించే సులభమైన అంచనా.',
    'needs approach': 'నీడ్స్ అప్రోచ్ (Needs Approach) అంటే: మీ కుటుంబ నెలవారీ ఖర్చులు, అప్పులు మరియు భవిష్యత్ లక్ష్యాలను కూడి, అందులో మీ వద్ద ఉన్న పొదుపు మరియు పాత బీమాను తీసివేసి అవసరమైన కవర్‌ను లెక్కించే పద్ధతి.',
    'term insurance': 'టర్మ్ ఇన్సూరెన్స్ (Term Insurance) అంటే: తక్కువ ప్రీమియంతో మీ కుటుంబానికి పెద్ద మొత్తంలో రక్షణ (Sum Assured) ఇచ్చే ప్యూర్ ప్రొటెక్షన్ ప్లాన్.',
    premium: 'ప్రీమియం (Premium) అంటే: మీ బీమా పాలసీని కొనసాగించడానికి మీరు నెలవారీగా లేదా సంవత్సరానికి చెల్లించే మొత్తం. ఖచ్చితమైన ప్రీమియం అధికారిక రేటు పట్టిక నుంచే వస్తుంది.',
  },
  hi: {
    'sum assured': 'सम एश्योर्ड (Sum Assured) का मतलब है: पॉलिसी चालू रहते हुए मृत्यु होने पर बीमा कंपनी आपके परिवार (नॉमिनी) को जो तय राशि देने का वादा करती है (पॉलिसी शर्तों के अनुसार)।',
    'human life value': 'ह्यूमन लाइफ वैल्यू (HLV) का मतलब है: आपकी कमाई के बाकी वर्षों के आधार पर आपके परिवार को आर्थिक सुरक्षा देने के लिए कितने बीमा कवर की ज़रूरत है, इसका अनुमान।',
    'needs approach': 'नीड्स अप्रोच (Needs Approach) में परिवार के मासिक खर्च, कर्ज़ और भविष्य के लक्ष्यों को जोड़ा जाता है, और फिर मौजूदा बचत व बीमा को घटाकर ज़रूरी कवर निकाला जाता है।',
    'term insurance': 'टर्म इंश्योरेंस (Term Insurance) एक शुद्ध सुरक्षा प्लान है जो कम प्रीमियम में आपके परिवार के लिए बड़ा बीमा कवर देता है।',
    premium: 'प्रीमियम (Premium) वह राशि है जो आप पॉलिसी चालू रखने के लिए हर महीने या साल भर में चुकाते हैं। सटीक प्रीमियम आधिकारिक रेट टेबल से ही तय होता है।',
  },
};

export function getLocalizedGlossaryExplanation(term = '', lang = 'en') {
  const table = LOCALIZED_GLOSSARY[lang];
  if (!table) return null;
  const lower = String(term ?? '').toLowerCase();
  for (const [key, text] of Object.entries(table)) {
    if (lower.includes(key)) return text;
  }
  return null;
}
